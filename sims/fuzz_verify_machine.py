#!/usr/bin/env python3
"""
Mark 1 4-Corner Pallet-Subway — Exhaustive 500-Scenario Fuzz & Invariant Verifier.

Implements the exact reconciled `SubwayMachine` discrete-event + C1/C2 continuous
kinematic scheduler (reconciling Reports 01, 02, 03, and 04) and fuzz-tests:
  - 500 randomized multi-seat interactive click histories across:
      * Pitch (2 Decks, MANUAL_RECEIVE & AUTO_RETURN_OWNER)
      * Nerts (4 Decks, MANUAL_RECEIVE & AUTO_RETURN_OWNER)
      * Solo (1 Deck, MANUAL_RECEIVE — both proud start & closed-cap start)
      * Rapid concurrent 4-corner sends, receive-before-send, send-during-shuffle,
        double-clicks, cancel/re-queue toggles, alternating corners, Cut/Play-Hand
        rituals (exercising AWAITING_PALLET), Case 5c 2-free-dock eviction chains,
        Case 6 busy rejections, and full 4-deck chaos!
  - All 6 mechanical, conservation, kinematic, drum-continuity, and camera invariants
    asserted at EVERY 50 ms step (and every internal 120 Hz substep for hard interlocks).
  - Exact analytical verification of C-chute spline tangency, 9:00 unload continuity,
    Ø340 turret bore containment, and Seated POV camera wall + HUD clearance.
"""

from __future__ import annotations

import json
import math
import random
import sys
import time
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

# =============================================================================
# 1. CANONICAL MARK 1 CONSTANTS (Reconciled from specs/four_corner_subway.json)
# =============================================================================

CORNERS = ("SE", "NE", "NW", "SW")

SPOKE_DEG: Dict[str, float] = {
    "SW": -135.0,
    "SE": -45.0,
    "VAULT": 0.0,
    "NE": 45.0,
    "PARK": 90.0,
    "NW": 135.0,
}

# Exact dimensions (mm)
Z_TOP = 749.30
Z_SLAB_BOT = 704.85
R_STATION = 485.0
R_WAIT = 294.5        # >= 294.0 mm strictly clear of passive swing-gate (254.5 mm sweep)
R_DOCK = 250.0
R_GATE_HINGE = 203.0
Z_GATE_HINGE = 709.35
Z_NOSE_ROLLER = 700.0
R_NOSE_ROLLER = 5.0

PALLET_H = 3.5
DECK_H = 17.8

Z_PAL_TRANSIT = 670.0
Z_CORNER_PARK = 665.0
Z_BRIDGE_APPROACH = 668.2  # Reconciled: > 668.0 mm EVERYWHERE outside vault!
Z_BRIDGE_LIFT = 674.0
Z_PAL_RECV_BOT = 741.3
Z_PAL_PROUD_BOT = 747.3
Z_VAULT_PASS = 518.0
Z_COMB_HANDOFF = 531.0
Z_PAL_COMB_KISS = Z_COMB_HANDOFF - PALLET_H  # 527.5 mm exact zero-jump crossing!

X_IN_COMB = 55.0
X_OUT_COMB = -90.0
AIRLOCK_OPEN_MM = 60.0
PICK_BAIL_MAX_DEG = 32.0   # Reconciled Report 01 (+32 deg clears pallet +20.77 mm & clamLid)

S_ROT_LIMIT = 65.0         # Strict |s| <= 65.0 mm during Bridge rotation (R_max = 167.5 <= 170)

# Deep Vault 188.4 mm 54-Slot Drum exact analytical geometry (Report 02 §4.1)
DRUM_CX = 43.0
DRUM_CZ = 415.0
R_SLOT_CARD = 63.0
X_FRR_NIP = 107.86
Z_FRR_NIP = 551.90
R_CHUTE = 38.0
CHUTE_CX = X_FRR_NIP
CHUTE_CZ = Z_FRR_NIP - R_CHUTE  # 513.90
PHI_ENTRY = (
    math.acos(R_CHUTE / math.hypot(CHUTE_CX - DRUM_CX, CHUTE_CZ - DRUM_CZ))
    - math.atan2(CHUTE_CX - DRUM_CX, CHUTE_CZ - DRUM_CZ)
)
P_EXIT_X = CHUTE_CX + R_CHUTE * math.sin(PHI_ENTRY)
P_EXIT_Z = CHUTE_CZ - R_CHUTE * math.cos(PHI_ENTRY)
R_EXIT = math.hypot(P_EXIT_X - DRUM_CX, P_EXIT_Z - DRUM_CZ)
L1 = X_FRR_NIP - X_IN_COMB
ALPHA_END = math.pi - PHI_ENTRY
L2 = R_CHUTE * ALPHA_END
L3 = R_EXIT - R_SLOT_CARD
L_TOT = L1 + L2 + L3

SPEED_PROFILES = {
    "GAME_1X": {"subwayScale": 1.0, "vaultShuffleS": 12.15},
    "GAME_2X": {"subwayScale": 1.35, "vaultShuffleS": 6.08},
    "GAME_4X": {"subwayScale": 1.75, "vaultShuffleS": 3.04},
}


# =============================================================================
# 2. C1/C2 CONTINUOUS MATH & RIGID-BODY CONTACT PRIMITIVES
# =============================================================================

def clamp(x: float, lo: float, hi: float) -> float:
    return lo if x < lo else hi if x > hi else x


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def quintic(u: float) -> float:
    t = clamp(u, 0.0, 1.0)
    return t * t * t * (10.0 + t * (-15.0 + 6.0 * t))


def smootherstep(e0: float, e1: float, x: float) -> float:
    if e1 <= e0:
        return 0.0 if x < e0 else 1.0
    return quintic((x - e0) / (e1 - e0))


def smooth_max(a: float, b: float, eps: float = 0.0) -> float:
    if eps <= 0.0:
        return a if a > b else b
    h = clamp(0.5 + 0.5 * (b - a) / eps, 0.0, 1.0)
    return a + (b - a) * h + eps * h * (1.0 - h)


def smooth_min(a: float, b: float, eps: float = 0.0) -> float:
    return -smooth_max(-a, -b, eps)


def wrap_pi(a: float) -> float:
    return ((a + math.pi) % (2.0 * math.pi)) - math.pi


def mod_2pi(a: float) -> float:
    return a % (2.0 * math.pi)


def _int_smootherstep(x: float) -> float:
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 0.5 + (x - 1.0)
    x4 = x * x * x * x
    return x4 * (x * x - 3.0 * x + 2.5)


def c2_trapezoid(t: float, ramp: float = 0.06) -> float:
    u = clamp(t, 0.0, 1.0)
    return (
        ramp * _int_smootherstep(u / ramp)
        - ramp * _int_smootherstep((u - (1.0 - ramp)) / ramp)
    ) / (1.0 - ramp)


def stage1_x(s_mm: float) -> float:
    """Exact C1 Stage 1 telescoping law (Report 02 §2.3): R_max <= 167.50 mm for |s| <= 65."""
    if s_mm <= 65.0:
        return 0.36 * s_mm
    tau = clamp((s_mm - 65.0) / 185.0, 0.0, 1.0)
    return 0.36 * s_mm + 32.0 * tau * tau * (3.0 - 2.0 * tau)


def max_bridge_vertex_r(s_mm: float) -> float:
    """Worst-case 3D vertex radius of Stage 0, Stage 1 (L=264, y=+-60.5), Nose Roller, Stage 2, and Pallet."""
    s1 = stage1_x(s_mm)
    r_s0 = math.hypot(156.0, 61.0)  # 167.50 mm
    r_s1_front = math.hypot(s1 + 132.0, 60.5)
    r_s1_rear = math.hypot(s1 - 132.0, 60.5)
    r_nose = math.hypot(s1 + 132.0 + R_NOSE_ROLLER, 47.0)
    r_s2 = math.hypot(abs(s_mm) + 82.0, 59.0) if s_mm >= 0 else math.hypot(abs(s_mm) + 37.0, 59.0)
    r_pal = math.hypot(abs(s_mm) + 34.0, 49.5)
    return max(r_s0, r_s1_front, r_s1_rear, r_nose, r_s2, r_pal)


def swing_gate_open_frac(theta_deg: float, s_mm: float, spoke_deg: float) -> float:
    """Pure geometric rigid-body cam contact law for passive swing-gate of spoke k (Report 02 §2.3)."""
    ang_err = abs(((theta_deg - spoke_deg + 180.0) % 360.0) - 180.0)
    align = 1.0 - smootherstep(0.5, 6.0, ang_err)
    if align <= 0.0:
        return 0.0
    r_nose = stage1_x(s_mm) + 132.0
    dr = r_nose - R_GATE_HINGE
    dz = Z_GATE_HINGE - Z_NOSE_ROLLER
    h = math.hypot(dr, dz)
    phi_deg = math.degrees(math.atan2(dr, dz) + math.asin(clamp(R_NOSE_ROLLER / h, -1.0, 1.0)))
    phi_clamped = smooth_min(84.0, smooth_max(0.0, phi_deg, 3.0), 3.0)
    return align * clamp(phi_clamped / 84.0, 0.0, 1.0)


def polar_to_xyz(r: float, deg: float, z: float) -> Tuple[float, float, float]:
    rad = math.radians(deg)
    return (r * math.cos(rad), r * math.sin(rad), z)


def slot_align_angle(slot_idx: int) -> float:
    """Corrected drum slot alignment angle (Report 02 §4.2): +a_s - PHI_ENTRY."""
    a_s = ((slot_idx + 0.5) / 54.0) * 2.0 * math.pi
    return a_s - PHI_ENTRY


def eval_peel_spline(s_arc: float) -> Tuple[float, float, float]:
    """Exact C1 3-segment arc-length peel spline (x, z, rotY)."""
    if s_arc <= L1:
        return (X_IN_COMB + s_arc, Z_FRR_NIP, 0.0)
    if s_arc <= L1 + L2:
        a = (s_arc - L1) / R_CHUTE
        return (CHUTE_CX + R_CHUTE * math.sin(a), CHUTE_CZ + R_CHUTE * math.cos(a), a)
    r = R_EXIT - (s_arc - L1 - L2)
    return (DRUM_CX + r * math.cos(PHI_ENTRY), DRUM_CZ + r * math.sin(PHI_ENTRY), ALPHA_END)


# =============================================================================
# 3. MOTION SEGMENT & MACHINE DATA MODEL
# =============================================================================

@dataclass
class MotionSegment:
    start: float
    target: float
    duration: float
    elapsed: float = 0.0
    done: bool = False

    @staticmethod
    def create(start: float, target: float, v_max: float, a_max: float, min_dur: float = 0.06) -> "MotionSegment":
        dist = abs(target - start)
        if dist < 1e-5:
            return MotionSegment(target, target, 0.0, 0.0, True)
        t_vel = (1.875 * dist) / v_max
        t_acc = math.sqrt((5.7735 * dist) / a_max)
        dur = max(min_dur, t_vel, t_acc)
        return MotionSegment(start, target, dur, 0.0, False)

    def step(self, dt: float) -> Tuple[float, bool]:
        if self.done or self.duration <= 0.0:
            self.done = True
            return self.target, True
        self.elapsed += dt
        u = min(1.0, self.elapsed / self.duration)
        if u >= 1.0:
            self.done = True
            return self.target, True
        return self.start + (self.target - self.start) * quintic(u), False


@dataclass
class PalletState:
    id: str
    mesh_key: str
    location: str  # 'spoke' | 'park' | 'bridge'
    spoke_id: Optional[str]
    r: float
    z: float
    deg: float
    deck_id: Optional[str] = None


@dataclass
class DeckState:
    id: str
    present: bool
    location: str  # 'inactive'|'table_on_cap'|'hand_hover'|'table_proud'|'pallet'|'input_comb'|'shuffling'|'output_comb'
    corner_id: Optional[str]
    pallet_id: Optional[str]
    owner_corner: str
    shuffled: bool
    card_count: int = 54
    r: float = R_STATION
    deg: float = -45.0
    z: float = Z_TOP + 1.5
    world_x: float = 0.0
    world_y: float = 0.0
    world_z: float = 0.0


@dataclass
class CornerController:
    id: str
    angle_deg: float
    state: str = "CLOSED_IDLE"
    state_time: float = 0.0
    pallet_id: Optional[str] = None
    table_deck_id: Optional[str] = None
    outbound_intent: Optional[str] = None

    cam_stroke_mm: float = 0.0
    cam_target_mode: str = "PROUD"
    cam_motion: Optional[MotionSegment] = None
    cam_motion_queue: List[MotionSegment] = field(default_factory=list)

    sled_r: float = R_STATION
    sled_motion: Optional[MotionSegment] = None

    hand_z: float = Z_TOP
    hand_motion: Optional[MotionSegment] = None

    glow: float = 0.0
    cap_r: float = 0.0
    cap_z_top: float = Z_TOP
    lift_z_bot: float = Z_CORNER_PARK
    collar_z_bot: float = 714.5
    swing_gate_open: float = 0.0


@dataclass
class ParkPocketState:
    angle_deg: float = 90.0
    dock_r: float = R_DOCK
    seat_z: float = Z_PAL_TRANSIT
    pallet_id: Optional[str] = None


@dataclass
class BridgeMicroStep:
    op: str
    to: float = 0.0
    corner_id: Optional[str] = None
    target: Optional[str] = None
    intent: Optional[str] = None
    motion: Optional[MotionSegment] = None


@dataclass
class BridgeState:
    deg: float = -45.0
    s: float = 0.0
    z_pal: float = Z_BRIDGE_LIFT
    pallet_id: Optional[str] = None
    job_kind: Optional[str] = None
    job_target: Optional[str] = None
    job_intent: Optional[str] = None
    job_label: str = "Idle"
    micro_queue: List[BridgeMicroStep] = field(default_factory=list)
    active_micro: Optional[BridgeMicroStep] = None


@dataclass
class AirlockState:
    open_mm: float = 0.0


@dataclass
class VaultState:
    state: str = "IDLE"
    state_time: float = 0.0
    input_deck_id: Optional[str] = None
    shuffling_deck_id: Optional[str] = None
    output_deck_id: Optional[str] = None

    input_comb_z: float = Z_COMB_HANDOFF
    output_comb_z: float = Z_COMB_HANDOFF
    pick_bail_open: float = 1.0  # 1.0 = +32 deg clear, 0.0 = engaged on FRR nip
    plow_engage: float = 0.0     # 0.0 = retracted (+45 deg), 1.0 = engaged (0 deg)
    drum_angle_rad: float = 0.0
    drum_angles: List[float] = field(default_factory=list)
    drum_angle_end: float = 0.0
    unload_triggers: List[Tuple[float, int]] = field(default_factory=list)
    total_cards: int = 54
    cards_peeled: int = 0
    cards_unloaded: int = 0
    permutation: List[int] = field(default_factory=list)
    drum_slots_occupied: List[bool] = field(default_factory=lambda: [False] * 54)
    shuffle_com_xyz: Tuple[float, float, float] = (X_IN_COMB, 0.0, Z_COMB_HANDOFF)


@dataclass
class EvictionPlan:
    target_corner: str
    temp_dock: str
    reloc_dock: str
    phase: str


# =============================================================================
# 4. RECONCILED DEADLOCK-FREE `SubwayMachine` ENGINE
# =============================================================================

class SubwayMachine:
    FIXED_DT = 1.0 / 120.0

    INBOUND_PLAYER_STATES = frozenset({
        "AWAITING_PALLET", "OPENING_FOR_DROP", "DROPPING_DECK",
        "LOWERING_AND_SEALING", "TRANSIT_INWARD_WAIT", "WAITING_AT_GATE",
        "DOCKING_INWARD", "BRIDGE_HANDOFF_IN",
    })
    OUTBOUND_PLAYER_STATES = frozenset({
        "OPENING_TO_OFFER", "OFFERED_PROUD", "CUTTING_RITUAL",
        "PLAYING_HAND", "AUTO_CLOSING_EMPTY",
    })

    def __init__(self, seed: int = 42):
        self.rng = random.Random(seed)
        self.sim_time = 0.0
        self.dt_accum = 0.0
        self.speed_profile = "GAME_2X"
        self.delivery_policy = "MANUAL_RECEIVE"
        self.scenario = "pitch"
        self.hands_shuffled = 0

        self.pallets: Dict[str, PalletState] = {}
        self.decks: Dict[str, DeckState] = {}
        self.corners: Dict[str, CornerController] = {}
        self.park = ParkPocketState()
        self.bridge = BridgeState()
        self.airlock = AirlockState()
        self.vault = VaultState()

        self.send_queue: List[str] = []
        self.receive_queue: List[str] = []
        self.pallet_call_queue: List[str] = []
        self.spoke_lock: Dict[str, Optional[str]] = {c: None for c in CORNERS}
        self.eviction_plan: Optional[EvictionPlan] = None

        self.substep_violations: List[str] = []
        self.max_handoff_jump_mm = 0.0
        self.max_bridge_rot_r = 0.0
        self.max_drum_omega = 0.0
        self.max_drum_transition_snap = 0.0
        self.eviction_count = 0
        self.direct_reuse_count = 0
        self.staged_self_offer_count = 0
        self.one_pass_swap_count = 0
        self._uloop_dropped = False

        self.load_scenario("pitch")

    def load_scenario(
        self,
        scenario: str,
        delivery_policy: Optional[str] = None,
        speed_profile: str = "GAME_2X",
        solo_on_cap: bool = False,
    ) -> None:
        self.scenario = scenario
        self.speed_profile = speed_profile
        self.sim_time = 0.0
        self.dt_accum = 0.0
        self.hands_shuffled = 0
        self.send_queue.clear()
        self.receive_queue.clear()
        self.pallet_call_queue.clear()
        self.spoke_lock = {c: None for c in CORNERS}
        self.eviction_plan = None
        self.substep_violations.clear()

        self.corners = {c: CornerController(id=c, angle_deg=SPOKE_DEG[c]) for c in CORNERS}
        self.park = ParkPocketState()
        self.bridge = BridgeState(deg=-45.0, s=0.0, z_pal=Z_BRIDGE_LIFT)
        self.airlock = AirlockState(open_mm=0.0)
        self.vault = VaultState(drum_angle_rad=slot_align_angle(0))

        self.pallets = {
            "P0": PalletState("P0", "SE", "spoke", "SE", R_STATION, Z_PAL_TRANSIT, SPOKE_DEG["SE"]),
            "P1": PalletState("P1", "NE", "spoke", "NE", R_STATION, Z_PAL_TRANSIT, SPOKE_DEG["NE"]),
            "P2": PalletState("P2", "NW", "spoke", "NW", R_STATION, Z_PAL_TRANSIT, SPOKE_DEG["NW"]),
            "P3": PalletState("P3", "SW", "spoke", "SW", R_STATION, Z_PAL_TRANSIT, SPOKE_DEG["SW"]),
        }
        self.decks = {
            c: DeckState(id=c, present=False, location="inactive", corner_id=None, pallet_id=None, owner_corner=c, shuffled=False)
            for c in CORNERS
        }

        if scenario == "pitch":
            self.delivery_policy = delivery_policy or "MANUAL_RECEIVE"
            self._assign_pallet_to_spoke("P0", "SE", proud_deck="SE")
            self._assign_pallet_to_park("P1")
            self._assign_pallet_to_spoke("P2", "NW")
            self._assign_pallet_to_spoke("P3", "SW")
            d_ne = self.decks["NE"]
            d_ne.present = True
            d_ne.location = "output_comb"
            d_ne.shuffled = True
            self.vault.output_deck_id = "NE"
            self.bridge.deg = SPOKE_DEG["SE"]

        elif scenario == "nerts":
            self.delivery_policy = delivery_policy or "MANUAL_RECEIVE"
            for pid, cid in (("P0", "SE"), ("P1", "NE"), ("P2", "NW"), ("P3", "SW")):
                self._assign_pallet_to_spoke(pid, cid, proud_deck=cid)
            self.bridge.deg = 0.0

        elif scenario == "solo":
            self.delivery_policy = delivery_policy or "MANUAL_RECEIVE"
            if solo_on_cap:
                for pid, cid in (("P0", "SE"), ("P1", "NE"), ("P2", "NW"), ("P3", "SW")):
                    self._assign_pallet_to_spoke(pid, cid)
                d_se = self.decks["SE"]
                d_se.present = True
                d_se.location = "table_on_cap"
                d_se.corner_id = "SE"
                d_se.r = R_STATION
                d_se.deg = SPOKE_DEG["SE"]
                d_se.z = Z_TOP
                self.corners["SE"].table_deck_id = "SE"
            else:
                self._assign_pallet_to_spoke("P0", "SE", proud_deck="SE")
                self._assign_pallet_to_spoke("P1", "NE")
                self._assign_pallet_to_spoke("P2", "NW")
                self._assign_pallet_to_spoke("P3", "SW")
            self.bridge.deg = 0.0
        else:
            raise ValueError(f"Unknown scenario: {scenario}")

        for c in self.corners.values():
            self._derive_corner_kinematics(c)
        self._update_passive_swing_gates()
        self._sync_attached_poses()

    def _assign_pallet_to_spoke(self, pid: str, cid: str, proud_deck: Optional[str] = None) -> None:
        p = self.pallets[pid]
        c = self.corners[cid]
        p.location = "spoke"
        p.spoke_id = cid
        p.r = R_STATION
        p.deg = SPOKE_DEG[cid]
        p.z = Z_PAL_PROUD_BOT if proud_deck else Z_PAL_TRANSIT
        p.deck_id = proud_deck
        c.pallet_id = pid
        c.sled_r = R_STATION
        if proud_deck:
            c.state = "OFFERED_PROUD"
            c.cam_target_mode = "PROUD"
            c.cam_stroke_mm = 185.13
            d = self.decks[proud_deck]
            d.present = True
            d.location = "table_proud"
            d.corner_id = cid
            d.pallet_id = pid
            d.shuffled = False
            d.r = R_STATION
            d.deg = SPOKE_DEG[cid]
            d.z = Z_PAL_PROUD_BOT + PALLET_H
        else:
            c.state = "CLOSED_IDLE"
            c.cam_stroke_mm = 0.0

    def _assign_pallet_to_park(self, pid: str) -> None:
        p = self.pallets[pid]
        p.location = "park"
        p.spoke_id = None
        p.r = R_DOCK
        p.deg = SPOKE_DEG["PARK"]
        p.z = Z_PAL_TRANSIT
        p.deck_id = None
        self.park.pallet_id = pid

    @staticmethod
    def _lift_kiss_stroke(mode: str) -> float:
        lift_peak = Z_PAL_PROUD_BOT if mode == "PROUD" else Z_PAL_RECV_BOT
        target_u = (Z_PAL_TRANSIT - Z_CORNER_PARK) / (lift_peak - Z_CORNER_PARK)
        lo, hi = 0.0, 1.0
        for _ in range(30):
            mid = 0.5 * (lo + hi)
            if quintic(mid) < target_u:
                lo = mid
            else:
                hi = mid
        return 135.0 + 45.13 * (0.5 * (lo + hi))

    def _derive_corner_kinematics(self, c: CornerController) -> None:
        s = c.cam_stroke_mm
        lift_peak = Z_PAL_PROUD_BOT if c.cam_target_mode == "PROUD" else Z_PAL_RECV_BOT
        drop_u = quintic((s - 2.0) / 18.0)
        c.cap_z_top = Z_TOP - 10.0 * drop_u
        tuck_u = quintic((s - 20.0) / 115.0)
        c.cap_r = 115.0 * tuck_u
        lift_u = quintic((s - 135.0) / 45.13)
        c.lift_z_bot = Z_CORNER_PARK + (lift_peak - Z_CORNER_PARK) * lift_u
        collar_u = quintic((c.lift_z_bot - 710.5) / 30.0)
        c.collar_z_bot = 714.5 + (741.6 - 714.5) * collar_u

    def _start_corner_cam_split(self, c: CornerController, target_stroke: float) -> None:
        s_kiss = self._lift_kiss_stroke(c.cam_target_mode)
        cur = c.cam_stroke_mm
        c.cam_motion_queue.clear()
        if (cur < s_kiss - 0.1 and target_stroke > s_kiss + 0.1) or (cur > s_kiss + 0.1 and target_stroke < s_kiss - 0.1):
            seg1 = MotionSegment.create(cur, s_kiss, 145.0, 620.0, 0.12)
            seg2 = MotionSegment.create(s_kiss, target_stroke, 145.0, 620.0, 0.12)
            c.cam_motion = seg1
            c.cam_motion_queue.append(seg2)
        else:
            c.cam_motion = MotionSegment.create(cur, target_stroke, 145.0, 620.0, 0.12)

    def _step_corner_cam(self, c: CornerController, dt: float) -> bool:
        if c.cam_motion is None:
            return True
        val, done = c.cam_motion.step(dt)
        c.cam_stroke_mm = val
        if done:
            if c.cam_motion_queue:
                c.cam_motion = c.cam_motion_queue.pop(0)
                return False
            c.cam_motion = None
            return True
        return False

    def get_tabletop_deck_at(self, corner_id: str) -> Optional[DeckState]:
        for d in self.decks.values():
            if d.present and d.corner_id == corner_id and d.location in ("table_proud", "table_on_cap", "hand_hover"):
                return d
        return None

    def click_corner(self, corner_id: str) -> Tuple[bool, str]:
        if self.get_tabletop_deck_at(corner_id) is not None:
            return self.send_from_corner(corner_id)
        return self.request_or_toggle_receive(corner_id)

    def send_from_corner(self, corner_id: str) -> Tuple[bool, str]:
        c = self.corners[corner_id]
        deck = self.get_tabletop_deck_at(corner_id)
        if deck is None:
            return False, "NO_DECK"
        if c.state == "OFFERED_PROUD" and deck.location == "table_proud":
            deck.shuffled = False
            deck.location = "pallet"
            deck.corner_id = None
            c.table_deck_id = None
            self._start_corner_cam_split(c, 0.0)
            c.state = "LOWERING_AND_SEALING"
            c.state_time = 0.0
            return True, "SEND_FROM_PROUD"
        if c.state == "CLOSED_IDLE" and deck.location == "table_on_cap":
            deck.shuffled = False
            if corner_id in self.receive_queue:
                self.receive_queue.remove(corner_id)
            if c.pallet_id is not None and self.spoke_lock[corner_id] is None and self.pallets[c.pallet_id].deck_id is None:
                self._begin_open_for_drop(c, deck)
                return True, "SEND_FROM_CAP"
            c.state = "AWAITING_PALLET"
            c.state_time = 0.0
            if corner_id not in self.pallet_call_queue:
                self.pallet_call_queue.append(corner_id)
            return True, "SEND_AWAITING_PALLET"
        return False, f"BUSY_{c.state}"

    def _begin_open_for_drop(self, c: CornerController, deck: DeckState) -> None:
        deck.location = "hand_hover"
        c.cam_target_mode = "RECEPTION"
        self._start_corner_cam_split(c, 180.13)
        c.hand_z = Z_TOP
        c.hand_motion = MotionSegment.create(Z_TOP, Z_TOP + 48.7, 320.0, 1400.0, 0.35)
        c.state = "OPENING_FOR_DROP"
        c.state_time = 0.0

    def request_or_toggle_receive(self, corner_id: str) -> Tuple[bool, str]:
        if corner_id in self.receive_queue:
            self.receive_queue.remove(corner_id)
            return True, "RECEIVE_CANCELED"
        return self.request_receive_at_corner(corner_id)

    def request_receive_at_corner(self, corner_id: str) -> Tuple[bool, str]:
        c = self.corners[corner_id]
        if self.get_tabletop_deck_at(corner_id) is not None:
            return False, "OCCUPIED_TABLETOP"
        if c.state in self.INBOUND_PLAYER_STATES or c.state in self.OUTBOUND_PLAYER_STATES:
            return False, f"BUSY_{c.state}"
        # Guard 1: Reject if an eviction plan or bridge delivery is ALREADY targeting this corner!
        if self.eviction_plan is not None and self.eviction_plan.target_corner == corner_id:
            return False, "ALREADY_RECEIVING_EVICTION"
        if self.bridge.job_kind == "DELIVER_SPOKE" and self.bridge.job_target == corner_id and self.bridge.job_intent == "OFFER_DECK":
            return False, "ALREADY_RECEIVING_BRIDGE"
        if c.outbound_intent == "OFFER_DECK" and c.state in (
            "MEETING_BRIDGE_PREWAIT", "MEETING_BRIDGE_WAIT_GATE", "MEETING_BRIDGE_DOCK",
            "BRIDGE_HANDOFF_OUT", "TRANSIT_OUTWARD",
        ):
            return False, "ALREADY_RECEIVING"
        if self.spoke_lock[corner_id] == "FETCH_IN":
            return False, "BUSY_FETCH_IN"
        if corner_id in self.receive_queue:
            return True, "ALREADY_QUEUED"
        self.receive_queue.append(corner_id)
        return True, "RECEIVE_QUEUED"

    def play_hand(self, corner_id: str) -> Tuple[bool, str]:
        c = self.corners[corner_id]
        deck = self.get_tabletop_deck_at(corner_id)
        if c.state != "OFFERED_PROUD" or deck is None:
            return False, "NO_PROUD_DECK"
        p = self.pallets[c.pallet_id]
        p.deck_id = None
        deck.pallet_id = None
        deck.location = "hand_hover"
        deck.shuffled = False
        c.table_deck_id = deck.id
        c.hand_z = Z_PAL_PROUD_BOT + PALLET_H
        c.hand_motion = MotionSegment.create(c.hand_z, Z_TOP + 65.0, 320.0, 1400.0, 0.35)
        c.state = "PLAYING_HAND"
        c.state_time = 0.0
        return True, "PLAY_HAND_STARTED"

    def cut_deck(self, corner_id: str) -> Tuple[bool, str]:
        c = self.corners[corner_id]
        deck = self.get_tabletop_deck_at(corner_id)
        if c.state != "OFFERED_PROUD" or deck is None:
            return False, "NO_PROUD_DECK"
        c.state = "CUTTING_RITUAL"
        c.state_time = 0.0
        return True, "CUT_STARTED"

    def step(self, real_dt: float) -> None:
        self.dt_accum += max(0.0, real_dt)
        profile = SPEED_PROFILES[self.speed_profile]
        sub_dt_scale = profile["subwayScale"]

        while self.dt_accum >= self.FIXED_DT - 1e-12:
            self.dt_accum -= self.FIXED_DT
            dt = self.FIXED_DT
            sub_dt = dt * sub_dt_scale
            self.sim_time += dt

            prev_theta = self.bridge.deg
            prev_drum = self.vault.drum_angle_rad
            prev_vault_state = self.vault.state

            for cid in CORNERS:
                self._step_corner(self.corners[cid], sub_dt)

            self._step_bridge(sub_dt)
            self._update_passive_swing_gates()
            self._step_vault(dt, profile)
            if self.vault.state != prev_vault_state and prev_vault_state in ("PEELING", "ENGAGING_PLOW", "UNLOADING"):
                self.max_drum_transition_snap = max(
                    self.max_drum_transition_snap, abs(self.vault.drum_angle_rad - prev_drum)
                )
            self._schedule_master()
            self._sync_attached_poses()
            self._check_substep_interlocks(prev_theta, prev_drum, dt)

    def _update_passive_swing_gates(self) -> None:
        for cid in CORNERS:
            self.corners[cid].swing_gate_open = swing_gate_open_frac(
                self.bridge.deg, self.bridge.s, SPOKE_DEG[cid]
            )

    def _step_corner(self, c: CornerController, dt: float) -> None:
        c.state_time += dt

        if c.state == "CLOSED_IDLE":
            self._derive_corner_kinematics(c)
            return

        if c.state == "AWAITING_PALLET":
            if (
                c.pallet_id is not None
                and self.pallets[c.pallet_id].deck_id is None
                and self.spoke_lock[c.id] is None
                and abs(c.sled_r - R_STATION) < 0.2
            ):
                if c.id in self.pallet_call_queue:
                    self.pallet_call_queue.remove(c.id)
                deck = self.decks[c.table_deck_id]
                self._begin_open_for_drop(c, deck)
            self._derive_corner_kinematics(c)
            return

        if c.state == "OPENING_FOR_DROP":
            cam_done = self._step_corner_cam(c, dt)
            hand_done = True
            if c.hand_motion is not None:
                c.hand_z, hand_done = c.hand_motion.step(dt)
                if hand_done:
                    c.hand_motion = None
            self._derive_corner_kinematics(c)
            if cam_done and hand_done:
                c.hand_motion = MotionSegment.create(c.hand_z, Z_PAL_RECV_BOT + PALLET_H, 320.0, 1400.0, 0.30)
                c.state = "DROPPING_DECK"
                c.state_time = 0.0
            return

        if c.state == "DROPPING_DECK":
            hand_done = True
            if c.hand_motion is not None:
                c.hand_z, hand_done = c.hand_motion.step(dt)
                if hand_done:
                    c.hand_motion = None
            self._derive_corner_kinematics(c)
            if hand_done and c.state_time >= 0.30:
                deck = self.decks[c.table_deck_id]
                p = self.pallets[c.pallet_id]
                p.deck_id = deck.id
                deck.pallet_id = p.id
                deck.location = "pallet"
                deck.corner_id = None
                c.table_deck_id = None
                self._start_corner_cam_split(c, 0.0)
                c.state = "LOWERING_AND_SEALING"
                c.state_time = 0.0
            return

        if c.state == "LOWERING_AND_SEALING":
            cam_done = self._step_corner_cam(c, dt)
            self._derive_corner_kinematics(c)
            if cam_done:
                c.sled_motion = MotionSegment.create(c.sled_r, R_WAIT, 550.0, 2158.0, 0.20)
                c.state = "TRANSIT_INWARD_WAIT"
                c.state_time = 0.0
            return

        if c.state == "TRANSIT_INWARD_WAIT":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                if c.id not in self.send_queue:
                    self.send_queue.append(c.id)
                c.state = "WAITING_AT_GATE"
                c.state_time = 0.0
            return

        if c.state == "WAITING_AT_GATE":
            if (
                self.bridge.active_micro is not None
                and self.bridge.active_micro.op == "WAIT_SPOKE_DOCK"
                and self.bridge.active_micro.corner_id == c.id
                and c.swing_gate_open >= 0.95
            ):
                c.sled_motion = MotionSegment.create(c.sled_r, R_DOCK, 550.0, 2158.0, 0.14)
                c.state = "DOCKING_INWARD"
                c.state_time = 0.0
            return

        if c.state == "DOCKING_INWARD":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "BRIDGE_HANDOFF_IN"
                c.state_time = 0.0
            return

        if c.state == "EVACUATING_EMPTY_INWARD":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "EVACUATING_WAIT_GATE"
                c.state_time = 0.0
            return

        if c.state == "EVACUATING_WAIT_GATE":
            if (
                self.bridge.active_micro is not None
                and self.bridge.active_micro.op == "WAIT_SPOKE_DOCK"
                and self.bridge.active_micro.corner_id == c.id
                and c.swing_gate_open >= 0.95
            ):
                c.sled_motion = MotionSegment.create(c.sled_r, R_DOCK, 700.0, 3800.0, 0.12)
                c.state = "EVACUATING_DOCK"
                c.state_time = 0.0
            return

        if c.state == "EVACUATING_DOCK":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "BRIDGE_HANDOFF_IN"
                c.state_time = 0.0
            return

        if c.state == "STAGED_CLOSED_AT_WAIT":
            if (
                self.bridge.active_micro is not None
                and self.bridge.active_micro.op == "WAIT_SPOKE_DOCK"
                and self.bridge.active_micro.corner_id == c.id
                and c.swing_gate_open >= 0.95
            ):
                p = self.pallets[c.pallet_id]
                vmax = 550.0 if p.deck_id else 700.0
                amax = 2158.0 if p.deck_id else 3800.0
                c.sled_motion = MotionSegment.create(c.sled_r, R_DOCK, vmax, amax, 0.14)
                c.state = "DOCKING_INWARD" if p.deck_id else "EVACUATING_DOCK"
                c.state_time = 0.0
            return

        if c.state == "BRIDGE_HANDOFF_IN":
            if c.pallet_id is None and self.bridge.z_pal >= Z_BRIDGE_LIFT - 0.15:
                c.sled_motion = MotionSegment.create(c.sled_r, R_STATION, 700.0, 3800.0, 0.18)
                c.state = "RETRACTING_EMPTY_SLED"
                c.state_time = 0.0
            return

        if c.state == "RETRACTING_EMPTY_SLED":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "CLOSED_IDLE"
                c.state_time = 0.0
                if not (self.eviction_plan and self.eviction_plan.target_corner == c.id):
                    if self.spoke_lock[c.id] in ("FETCH_IN", "EVACUATE_EMPTY", "TEMP_STAGE"):
                        self.spoke_lock[c.id] = None
                if c.table_deck_id is not None:
                    c.state = "AWAITING_PALLET"
                    if c.id not in self.pallet_call_queue:
                        self.pallet_call_queue.append(c.id)
            return

        if c.state == "MEETING_BRIDGE_PREWAIT":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "MEETING_BRIDGE_WAIT_GATE"
                c.state_time = 0.0
            return

        if c.state == "MEETING_BRIDGE_WAIT_GATE":
            if (
                self.bridge.active_micro is not None
                and self.bridge.active_micro.op == "WAIT_SLED_AT_DOCK"
                and self.bridge.active_micro.corner_id == c.id
                and c.swing_gate_open >= 0.95
            ):
                c.sled_motion = MotionSegment.create(c.sled_r, R_DOCK, 700.0, 3800.0, 0.12)
                c.state = "MEETING_BRIDGE_DOCK"
                c.state_time = 0.0
            return

        if c.state == "MEETING_BRIDGE_DOCK":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.state = "BRIDGE_HANDOFF_OUT"
                c.state_time = 0.0
            return

        if c.state == "BRIDGE_HANDOFF_OUT":
            if c.pallet_id is not None and self.bridge.z_pal <= Z_BRIDGE_APPROACH + 0.15:
                p = self.pallets[c.pallet_id]
                vmax = 550.0 if p.deck_id else 700.0
                amax = 2158.0 if p.deck_id else 3800.0
                if c.outbound_intent == "STAGE_TEMP":
                    c.sled_motion = MotionSegment.create(c.sled_r, R_WAIT, vmax, amax, 0.14)
                    c.state = "TRANSIT_OUTWARD_TEMP"
                else:
                    c.sled_motion = MotionSegment.create(c.sled_r, R_STATION, vmax, amax, 0.22)
                    c.state = "TRANSIT_OUTWARD"
                c.state_time = 0.0
            return

        if c.state == "TRANSIT_OUTWARD_TEMP":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                c.outbound_intent = None
                c.state = "STAGED_CLOSED_AT_WAIT"
                c.state_time = 0.0
                if not (self.eviction_plan and self.eviction_plan.temp_dock == c.id):
                    if self.spoke_lock[c.id] == "TEMP_STAGE":
                        self.spoke_lock[c.id] = None
            return

        if c.state == "TRANSIT_OUTWARD":
            c.sled_r, done = c.sled_motion.step(dt)
            if done:
                c.sled_motion = None
                intent = c.outbound_intent
                c.outbound_intent = None
                if intent == "OFFER_DECK":
                    c.cam_target_mode = "PROUD"
                    self._start_corner_cam_split(c, 185.13)
                    c.state = "OPENING_TO_OFFER"
                    c.state_time = 0.0
                elif intent == "SUPPLY_EMPTY_FOR_DROP":
                    self.spoke_lock[c.id] = None
                    if c.table_deck_id is not None:
                        self._begin_open_for_drop(c, self.decks[c.table_deck_id])
                    else:
                        c.state = "CLOSED_IDLE"
                else:
                    self.spoke_lock[c.id] = None
                    if c.table_deck_id is not None:
                        if c.id in self.pallet_call_queue:
                            self.pallet_call_queue.remove(c.id)
                        self._begin_open_for_drop(c, self.decks[c.table_deck_id])
                    else:
                        c.state = "CLOSED_IDLE"
            return

        if c.state == "OPENING_TO_OFFER":
            cam_done = self._step_corner_cam(c, dt)
            self._derive_corner_kinematics(c)
            if cam_done:
                p = self.pallets[c.pallet_id]
                d = self.decks[p.deck_id]
                d.location = "table_proud"
                d.corner_id = c.id
                self.spoke_lock[c.id] = None
                c.state = "OFFERED_PROUD"
                c.state_time = 0.0
            return

        if c.state == "OFFERED_PROUD":
            self._derive_corner_kinematics(c)
            return

        if c.state == "CUTTING_RITUAL":
            if c.state_time >= 1.40:
                c.state = "OFFERED_PROUD"
                c.state_time = 0.0
            return

        if c.state == "PLAYING_HAND":
            if c.hand_motion is not None:
                c.hand_z, done = c.hand_motion.step(dt)
                if done:
                    c.hand_motion = None
            if c.state_time >= 0.45 and c.hand_motion is None:
                self._start_corner_cam_split(c, 0.0)
                c.state = "AUTO_CLOSING_EMPTY"
                c.state_time = 0.0
            return

        if c.state == "AUTO_CLOSING_EMPTY":
            cam_done = self._step_corner_cam(c, dt)
            self._derive_corner_kinematics(c)
            if cam_done and c.hand_motion is None and c.hand_z > Z_TOP + 0.1:
                c.hand_motion = MotionSegment.create(c.hand_z, Z_TOP, 320.0, 1400.0, 0.25)
            hand_done = True
            if c.hand_motion is not None:
                c.hand_z, hand_done = c.hand_motion.step(dt)
                if hand_done:
                    c.hand_motion = None
            if cam_done and hand_done and abs(c.hand_z - Z_TOP) < 0.1:
                d = self.decks[c.table_deck_id]
                d.location = "table_on_cap"
                c.state = "CLOSED_IDLE"
                c.state_time = 0.0
            return

    def _start_bridge_job(self, kind: str, target_corner: Optional[str], intent: Optional[str], label: str) -> None:
        b = self.bridge
        b.job_kind = kind
        b.job_target = target_corner
        b.job_intent = intent
        b.job_label = label
        b.active_micro = None

        if kind == "FETCH_SPOKE":
            assert target_corner is not None
            c = self.corners[target_corner]
            if c.state == "CLOSED_IDLE":
                c.sled_motion = MotionSegment.create(c.sled_r, R_WAIT, 700.0, 3800.0, 0.18)
                c.state = "EVACUATING_EMPTY_INWARD"
                c.state_time = 0.0
            deg = SPOKE_DEG[target_corner]
            ops: List[BridgeMicroStep] = []
            if abs(b.z_pal - Z_BRIDGE_APPROACH) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_APPROACH))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=0.0))
            if abs(b.deg - deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=deg))
            ops.extend([
                BridgeMicroStep("MOVE_S", to=R_DOCK),
                BridgeMicroStep("WAIT_SPOKE_DOCK", corner_id=target_corner),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_TRANSIT),
                BridgeMicroStep("ATTACH", target=target_corner),
                BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT),
                BridgeMicroStep("WAIT_SLED_CLEAR", corner_id=target_corner),
                BridgeMicroStep("MOVE_S", to=0.0),
            ])
            b.micro_queue = ops

        elif kind == "FETCH_PARK":
            deg = SPOKE_DEG["PARK"]
            ops = []
            if abs(b.z_pal - Z_BRIDGE_APPROACH) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_APPROACH))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=0.0))
            if abs(b.deg - deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=deg))
            ops.extend([
                BridgeMicroStep("MOVE_S", to=R_DOCK),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_TRANSIT),
                BridgeMicroStep("ATTACH", target="PARK"),
                BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT),
                BridgeMicroStep("MOVE_S", to=0.0),
            ])
            b.micro_queue = ops

        elif kind == "DELIVER_SPOKE":
            assert target_corner is not None
            c = self.corners[target_corner]
            c.outbound_intent = intent
            if abs(c.sled_r - R_WAIT) > 0.2:
                c.sled_motion = MotionSegment.create(c.sled_r, R_WAIT, 700.0, 3800.0, 0.16)
                c.state = "MEETING_BRIDGE_PREWAIT"
            else:
                c.state = "MEETING_BRIDGE_WAIT_GATE"
            c.state_time = 0.0
            deg = SPOKE_DEG[target_corner]
            ops = []
            if abs(b.z_pal - Z_BRIDGE_LIFT) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=0.0))
            if abs(b.deg - deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=deg))
            ops.extend([
                BridgeMicroStep("MOVE_S", to=R_DOCK),
                BridgeMicroStep("WAIT_SLED_AT_DOCK", corner_id=target_corner),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_TRANSIT),
                BridgeMicroStep("DETACH", target=target_corner, intent=intent),
                BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_APPROACH),
                BridgeMicroStep("WAIT_SLED_CLEAR", corner_id=target_corner),
                BridgeMicroStep("MOVE_S", to=0.0),
            ])
            b.micro_queue = ops

        elif kind == "PARK_PALLET":
            deg = SPOKE_DEG["PARK"]
            ops = []
            if abs(b.z_pal - Z_BRIDGE_LIFT) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=0.0))
            if abs(b.deg - deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=deg))
            ops.extend([
                BridgeMicroStep("MOVE_S", to=R_DOCK),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_TRANSIT),
                BridgeMicroStep("DETACH", target="PARK"),
                BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_APPROACH),
                BridgeMicroStep("MOVE_S", to=0.0),
            ])
            b.micro_queue = ops

        elif kind == "HOVER_VAULT_READY":
            ops = []
            if abs(b.z_pal - Z_BRIDGE_LIFT) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=X_IN_COMB))
            if abs(b.deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=0.0))
            if abs(b.s - X_IN_COMB) > 0.1:
                ops.append(BridgeMicroStep("MOVE_S", to=X_IN_COMB))
            b.micro_queue = ops

        elif kind == "VAULT_U_LOOP":
            ops = []
            if abs(b.z_pal - Z_BRIDGE_LIFT) > 0.05:
                ops.append(BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT))
            if abs(b.s) > S_ROT_LIMIT:
                ops.append(BridgeMicroStep("MOVE_S", to=X_IN_COMB))
            if abs(b.deg) > 0.05:
                ops.append(BridgeMicroStep("MOVE_THETA", to=0.0))
            ops.extend([
                BridgeMicroStep("MOVE_S", to=X_IN_COMB),
                BridgeMicroStep("WAIT_VAULT_INPUT_READY"),
                BridgeMicroStep("SET_AIRLOCK", to=AIRLOCK_OPEN_MM),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_COMB_KISS),
                BridgeMicroStep("VAULT_DROP_HANDOFF"),
                BridgeMicroStep("MOVE_Z", to=Z_VAULT_PASS),
                BridgeMicroStep("MOVE_S", to=X_OUT_COMB),
                BridgeMicroStep("MOVE_Z", to=Z_PAL_COMB_KISS),
                BridgeMicroStep("VAULT_PICK_HANDOFF"),
                BridgeMicroStep("MOVE_Z", to=Z_BRIDGE_LIFT),
                BridgeMicroStep("SET_AIRLOCK", to=0.0),
                BridgeMicroStep("MOVE_S", to=0.0),
            ])
            b.micro_queue = ops

    def _step_bridge(self, dt: float) -> None:
        b = self.bridge
        if b.job_kind is None:
            return

        for _ in range(8):
            if b.active_micro is None:
                if not b.micro_queue:
                    b.job_kind = None
                    b.job_target = None
                    b.job_intent = None
                    b.job_label = "Idle"
                    return
                b.active_micro = b.micro_queue.pop(0)
                self._init_bridge_micro(b.active_micro)

            m = b.active_micro

            if m.op == "MOVE_S":
                b.s, done = m.motion.step(dt)
                if done:
                    b.active_micro = None
                return

            if m.op == "MOVE_THETA":
                b.deg, done = m.motion.step(dt)
                if done:
                    b.active_micro = None
                return

            if m.op == "MOVE_Z":
                b.z_pal, done = m.motion.step(dt)
                if done:
                    b.active_micro = None
                return

            if m.op == "SET_AIRLOCK":
                self.airlock.open_mm, done = m.motion.step(dt)
                if done:
                    b.active_micro = None
                return

            if m.op == "WAIT_SPOKE_DOCK":
                c = self.corners[m.corner_id]
                if c.state == "BRIDGE_HANDOFF_IN" and abs(c.sled_r - R_DOCK) < 0.05:
                    b.active_micro = None
                    continue
                return

            if m.op == "WAIT_SLED_AT_DOCK":
                c = self.corners[m.corner_id]
                if c.state == "BRIDGE_HANDOFF_OUT" and abs(c.sled_r - R_DOCK) < 0.05:
                    b.active_micro = None
                    continue
                return

            if m.op == "WAIT_SLED_CLEAR":
                c = self.corners[m.corner_id]
                if c.sled_r >= 294.0:
                    b.active_micro = None
                    continue
                return

            if m.op == "WAIT_VAULT_INPUT_READY":
                v = self.vault
                if (
                    v.state == "IDLE"
                    and v.input_deck_id is None
                    and v.pick_bail_open >= 0.94
                    and abs(v.input_comb_z - Z_COMB_HANDOFF) < 0.1
                    and abs(v.output_comb_z - Z_COMB_HANDOFF) < 0.1
                ):
                    b.active_micro = None
                    continue
                return

            if m.op == "ATTACH":
                self._exec_attach(m.target)
                b.active_micro = None
                continue

            if m.op == "DETACH":
                self._exec_detach(m.target)
                b.active_micro = None
                continue

            if m.op == "VAULT_DROP_HANDOFF":
                self._uloop_dropped = False
                pid = b.pallet_id
                if pid is not None and self.pallets[pid].deck_id is not None:
                    p = self.pallets[pid]
                    did = p.deck_id
                    p.deck_id = None
                    d = self.decks[did]
                    d.location = "input_comb"
                    d.pallet_id = None
                    self.vault.input_deck_id = did
                    self._uloop_dropped = True
                b.active_micro = None
                continue

            if m.op == "VAULT_PICK_HANDOFF":
                pid = b.pallet_id
                if pid is not None and self.pallets[pid].deck_id is None and self.vault.output_deck_id is not None:
                    did = self.vault.output_deck_id
                    self.vault.output_deck_id = None
                    p = self.pallets[pid]
                    p.deck_id = did
                    d = self.decks[did]
                    d.location = "pallet"
                    d.pallet_id = pid
                    if self._uloop_dropped:
                        self.one_pass_swap_count += 1
                self._uloop_dropped = False
                b.active_micro = None
                continue

            raise RuntimeError(f"Unknown bridge micro-op: {m.op}")

    def _init_bridge_micro(self, m: BridgeMicroStep) -> None:
        b = self.bridge
        loaded = b.pallet_id is not None and self.pallets[b.pallet_id].deck_id is not None
        if m.op == "MOVE_S":
            vmax = 520.0 if loaded else 660.0
            amax = 2158.0 if loaded else 4200.0
            m.motion = MotionSegment.create(b.s, m.to, vmax, amax, 0.08)
        elif m.op == "MOVE_THETA":
            vmax = 155.0 if loaded else 200.0
            amax = 460.0 if loaded else 680.0
            m.motion = MotionSegment.create(b.deg, m.to, vmax, amax, 0.08)
        elif m.op == "MOVE_Z":
            vmax = 480.0 if loaded else 560.0
            amax = 2940.0 if loaded else 4200.0
            m.motion = MotionSegment.create(b.z_pal, m.to, vmax, amax, 0.06)
        elif m.op == "SET_AIRLOCK":
            m.motion = MotionSegment.create(self.airlock.open_mm, m.to, 250.0, 1800.0, 0.25)

    def _exec_attach(self, source: str) -> None:
        b = self.bridge
        assert b.pallet_id is None
        if source == "PARK":
            pid = self.park.pallet_id
            assert pid is not None
            self.park.pallet_id = None
        else:
            c = self.corners[source]
            pid = c.pallet_id
            assert pid is not None
            c.pallet_id = None
        p = self.pallets[pid]
        before = polar_to_xyz(p.r, p.deg, p.z)
        p.location = "bridge"
        p.spoke_id = None
        p.r = b.s
        p.deg = b.deg
        p.z = b.z_pal
        after = polar_to_xyz(p.r, p.deg, p.z)
        jump = math.dist(before, after)
        self.max_handoff_jump_mm = max(self.max_handoff_jump_mm, jump)
        b.pallet_id = pid

    def _exec_detach(self, dest: str) -> None:
        b = self.bridge
        pid = b.pallet_id
        assert pid is not None
        p = self.pallets[pid]
        before = polar_to_xyz(p.r, p.deg, p.z)
        b.pallet_id = None
        if dest == "PARK":
            assert self.park.pallet_id is None
            self.park.pallet_id = pid
            p.location = "park"
            p.spoke_id = None
            p.r = R_DOCK
            p.deg = SPOKE_DEG["PARK"]
            p.z = Z_PAL_TRANSIT
        else:
            c = self.corners[dest]
            assert c.pallet_id is None
            c.pallet_id = pid
            p.location = "spoke"
            p.spoke_id = dest
            p.r = c.sled_r
            p.deg = SPOKE_DEG[dest]
            p.z = Z_PAL_TRANSIT
        after = polar_to_xyz(p.r, p.deg, p.z)
        jump = math.dist(before, after)
        self.max_handoff_jump_mm = max(self.max_handoff_jump_mm, jump)

    def _step_vault(self, dt: float, profile: Dict[str, float]) -> None:
        v = self.vault
        T = profile["vaultShuffleS"]
        scale = profile["subwayScale"]
        # Enforce real comb elevator physics (v_comb <= 480 * scale mm/s, a_comb <= 2400 * scale mm/s^2)
        # so STAGING_INPUT / STAGING_OUTPUT never launch cards off the Output Comb at 4x speed!
        v_comb = 480.0 * scale
        a_comb = 2400.0 * scale
        min_t_stage_in = max(1.875 * 116.0 / v_comb, math.sqrt(5.7735 * 116.0 / a_comb))
        min_t_stage_out = max(1.875 * 133.8 / v_comb, math.sqrt(5.7735 * 133.8 / a_comb))
        min_t_plow = max(0.14, 1.875 * 20.9 / v_comb)

        t_stage_in = max(T * 0.055, min_t_stage_in)
        t_plow_eng = max(T * 0.055, min_t_plow)
        t_stage_out = max(T * 0.055, min_t_stage_out)
        t_rem = max(1.2, T - (t_stage_in + t_plow_eng + t_stage_out))
        t_peel = t_rem * 0.778
        t_unload = t_rem * 0.222

        if v.state == "IDLE":
            v.pick_bail_open = 1.0
            v.plow_engage = 0.0
            airlock_sealed = (
                self.airlock.open_mm <= 0.05
                and self.bridge.z_pal >= Z_BRIDGE_APPROACH - 0.1
                and self.bridge.job_kind != "VAULT_U_LOOP"
            )
            if airlock_sealed and v.input_deck_id is not None:
                deck = self.decks[v.input_deck_id]
                v.shuffling_deck_id = v.input_deck_id
                v.total_cards = deck.card_count
                v.cards_peeled = 0
                v.cards_unloaded = 0
                perm = list(range(54))
                self.rng.shuffle(perm)
                v.permutation = perm[: v.total_cards]
                v.drum_slots_occupied = [False] * 54
                angles = [v.drum_angle_rad]
                for slot_s in v.permutation:
                    delta = wrap_pi(slot_align_angle(slot_s) - angles[-1])
                    angles.append(angles[-1] + delta)
                v.drum_angles = angles
                v.drum_angle_end = angles[-1]
                trigs = []
                for slot_s in v.permutation:
                    a_s = ((slot_s + 0.5) / 54.0) * 2.0 * math.pi
                    trigs.append((mod_2pi(math.pi - (a_s - v.drum_angle_end)), slot_s))
                trigs.sort(key=lambda item: item[0])
                v.unload_triggers = trigs
                v.shuffle_com_xyz = (X_IN_COMB, 0.0, Z_COMB_HANDOFF)
                v.state = "STAGING_INPUT"
                v.state_time = 0.0
            return

        v.state_time += dt

        if v.state == "STAGING_INPUT":
            u = min(1.0, v.state_time / t_stage_in)
            q = quintic(u)
            v.input_comb_z = lerp(Z_COMB_HANDOFF, Z_FRR_NIP - DECK_H, q)
            if v.output_deck_id is None:
                v.output_comb_z = lerp(Z_COMB_HANDOFF, DRUM_CZ, q)
            v.pick_bail_open = 1.0 - q
            v.shuffle_com_xyz = (X_IN_COMB, 0.0, v.input_comb_z)
            if u >= 1.0:
                self.decks[v.shuffling_deck_id].location = "shuffling"
                v.state = "PEELING"
                v.state_time = 0.0
            return

        if v.state == "PEELING":
            p_load = min(1.0, v.state_time / t_peel)
            f_idx = p_load * v.total_cards
            k = min(v.total_cards, int(math.floor(f_idx)))
            f = f_idx - k

            while v.cards_peeled < k:
                v.drum_slots_occupied[v.permutation[v.cards_peeled]] = True
                v.cards_peeled += 1

            v.input_comb_z = lerp(Z_FRR_NIP - DECK_H, Z_FRR_NIP, p_load)
            if k < v.total_cards:
                # Drum finishes indexing at f=0.66 (s_arc=152.9 mm, +9.1 mm BEFORE R=97 drum mouth!)
                v.drum_angle_rad = lerp(
                    v.drum_angles[k], v.drum_angles[k + 1], smootherstep(0.0, 0.66, f)
                )
            else:
                v.drum_angle_rad = v.drum_angle_end

            cx = lerp(X_IN_COMB, DRUM_CX, p_load)
            cz = lerp(Z_FRR_NIP - DECK_H, DRUM_CZ, p_load)
            v.shuffle_com_xyz = (cx, 0.0, cz)

            if p_load >= 1.0:
                v.input_deck_id = None
                v.drum_angle_rad = v.drum_angle_end
                v.state = "ENGAGING_PLOW"
                v.state_time = 0.0
            return

        if v.state == "ENGAGING_PLOW":
            u = min(1.0, v.state_time / t_plow_eng)
            q = quintic(u)
            v.drum_angle_rad = v.drum_angle_end
            v.input_comb_z = lerp(Z_FRR_NIP, Z_COMB_HANDOFF, q)
            v.pick_bail_open = q
            v.plow_engage = q
            v.shuffle_com_xyz = (DRUM_CX, 0.0, DRUM_CZ)
            if u >= 1.0:
                v.state = "UNLOADING"
                v.state_time = 0.0
            return

        if v.state == "UNLOADING":
            u = min(1.0, v.state_time / t_unload)
            sweep = 2.0 * math.pi * c2_trapezoid(u, 0.06)
            v.drum_angle_rad = v.drum_angle_end - sweep

            glide_w = 2.2 * (2.0 * math.pi / 54.0)
            n_landed = 0.0
            unloaded = 0
            for trig, slot_s in v.unload_triggers:
                if sweep >= trig:
                    v.drum_slots_occupied[slot_s] = False
                    unloaded += 1
                    n_landed += smootherstep(trig + 0.85 * glide_w, trig + glide_w, sweep)
            v.cards_unloaded = unloaded
            frac = n_landed / float(v.total_cards)
            v.output_comb_z = DRUM_CZ - DECK_H * frac
            v.shuffle_com_xyz = (lerp(DRUM_CX, X_OUT_COMB, frac), 0.0, lerp(DRUM_CZ, DRUM_CZ - DECK_H, frac))

            if u >= 1.0:
                v.drum_slots_occupied = [False] * 54
                v.cards_unloaded = v.total_cards
                v.output_comb_z = DRUM_CZ - DECK_H
                v.state = "STAGING_OUTPUT"
                v.state_time = 0.0
            return

        if v.state == "STAGING_OUTPUT":
            u = min(1.0, v.state_time / t_stage_out)
            q = quintic(u)
            v.plow_engage = 1.0 - q
            v.output_comb_z = lerp(DRUM_CZ - DECK_H, Z_COMB_HANDOFF, q)
            v.shuffle_com_xyz = (X_OUT_COMB, 0.0, v.output_comb_z)
            if u >= 1.0:
                finished_id = v.shuffling_deck_id
                v.output_deck_id = finished_id
                v.shuffling_deck_id = None
                self.decks[finished_id].location = "output_comb"
                self.decks[finished_id].shuffled = True
                self.hands_shuffled += 1
                v.state = "IDLE"
                v.state_time = 0.0
            return

    def _is_spoke_free_for_delivery(self, cid: str) -> bool:
        c = self.corners[cid]
        return (
            c.state == "CLOSED_IDLE"
            and c.pallet_id is None
            and c.table_deck_id is None
            and self.spoke_lock[cid] is None
        )

    def _is_spoke_holding_idle_empty_pallet(self, cid: str) -> bool:
        c = self.corners[cid]
        return (
            c.state == "CLOSED_IDLE"
            and c.pallet_id is not None
            and self.pallets[c.pallet_id].deck_id is None
            and self.spoke_lock[cid] is None
        )

    def _find_free_dock_for_temp_stage(self, exclude: Optional[str] = None) -> Optional[str]:
        if exclude != "PARK" and self.park.pallet_id is None:
            return "PARK"
        for cid in CORNERS:
            if cid == exclude:
                continue
            c = self.corners[cid]
            if c.state == "CLOSED_IDLE" and c.pallet_id is None and c.table_deck_id is None and self.spoke_lock[cid] is None:
                return cid
        for cid in CORNERS:
            if cid == exclude:
                continue
            c = self.corners[cid]
            if c.state == "AWAITING_PALLET" and c.pallet_id is None and self.spoke_lock[cid] is None:
                return cid
        return None

    def _get_free_docks_for_eviction(self, exclude: str) -> Tuple[Optional[str], Optional[str]]:
        free_list: List[str] = []
        if self.park.pallet_id is None:
            free_list.append("PARK")
        for cid in CORNERS:
            if cid == exclude:
                continue
            c = self.corners[cid]
            if c.pallet_id is None and self.spoke_lock[cid] is None and c.state in ("CLOSED_IDLE", "AWAITING_PALLET"):
                free_list.append(cid)
        if len(free_list) < 2:
            return None, None
        temp_dock = None
        for d in free_list:
            if d == "PARK" or self.corners[d].table_deck_id is None:
                temp_dock = d
                break
        if temp_dock is None:
            temp_dock = free_list[0]
        reloc_candidates = [d for d in free_list if d != temp_dock]
        reloc_dock = None
        for d in reloc_candidates:
            if d != "PARK" and self.corners[d].state == "AWAITING_PALLET":
                reloc_dock = d
                break
        if reloc_dock is None:
            reloc_dock = reloc_candidates[0]
        return temp_dock, reloc_dock

    def _resolve_delivery_destination(self, deck: DeckState) -> Optional[str]:
        if self.receive_queue:
            return self.receive_queue[0]
        if self.delivery_policy == "AUTO_RETURN_OWNER":
            owner = deck.owner_corner
            if self._can_eventually_receive(owner):
                return owner
            for cid in CORNERS:
                if self._can_eventually_receive(cid):
                    return cid
        return None

    def _can_eventually_receive(self, cid: str) -> bool:
        c = self.corners[cid]
        if self.get_tabletop_deck_at(cid) is not None:
            return False
        if c.state in self.INBOUND_PLAYER_STATES or c.state in self.OUTBOUND_PLAYER_STATES:
            return False
        if c.pallet_id is not None and self.pallets[c.pallet_id].deck_id is not None:
            return False
        return True

    def _consume_receive_if_matches(self, cid: str) -> None:
        if cid in self.receive_queue:
            self.receive_queue.remove(cid)

    def _find_idle_empty_pallet_spoke(self, exclude: Optional[str] = None) -> Optional[str]:
        for cid in CORNERS:
            if cid == exclude:
                continue
            c = self.corners[cid]
            if self._is_spoke_holding_idle_empty_pallet(cid) and c.table_deck_id is None:
                return cid
        for cid in CORNERS:
            if cid == exclude:
                continue
            if self._is_spoke_holding_idle_empty_pallet(cid):
                return cid
        return None

    def _find_staged_shuffled_dock(self) -> Optional[str]:
        if self.park.pallet_id is not None:
            p = self.pallets[self.park.pallet_id]
            if p.deck_id is not None and self.decks[p.deck_id].shuffled:
                return "PARK"
        for cid in CORNERS:
            c = self.corners[cid]
            if (
                c.state == "STAGED_CLOSED_AT_WAIT"
                and c.pallet_id is not None
                and self.spoke_lock[cid] is None
            ):
                p = self.pallets[c.pallet_id]
                if p.deck_id is not None and self.decks[p.deck_id].shuffled:
                    return cid
        return None

    def _has_pending_or_incoming_send(self) -> bool:
        if self.send_queue:
            return True
        for c in self.corners.values():
            if c.state in ("OPENING_FOR_DROP", "DROPPING_DECK", "LOWERING_AND_SEALING", "TRANSIT_INWARD_WAIT"):
                return True
        return False

    def _schedule_master(self) -> None:
        # Guard 3: Defensive hygiene — prune any stale receive_queue entry for a corner that
        # already holds a tabletop deck or is actively executing a player inbound/outbound ritual
        for cid in list(self.receive_queue):
            c = self.corners[cid]
            if (
                self.get_tabletop_deck_at(cid) is not None
                or c.state in self.INBOUND_PLAYER_STATES
                or c.state in self.OUTBOUND_PLAYER_STATES
                or (self.eviction_plan is not None and self.eviction_plan.target_corner == cid)
            ):
                self.receive_queue.remove(cid)

        # Instant self-promotion of any staged shuffled deck already waiting behind a requested receive door!
        for cid in list(self.receive_queue):
            c = self.corners[cid]
            if (
                c.state == "STAGED_CLOSED_AT_WAIT"
                and c.pallet_id is not None
                and self.spoke_lock[cid] is None
            ):
                p = self.pallets[c.pallet_id]
                if p.deck_id is not None and self.decks[p.deck_id].shuffled:
                    self.receive_queue.remove(cid)
                    self.spoke_lock[cid] = "DELIVER_OUT"
                    c.outbound_intent = "OFFER_DECK"
                    c.sled_motion = MotionSegment.create(c.sled_r, R_STATION, 550.0, 2158.0, 0.20)
                    c.state = "TRANSIT_OUTWARD"
                    c.state_time = 0.0
                    self.staged_self_offer_count += 1

        if self.bridge.job_kind is not None:
            return

        b = self.bridge
        v = self.vault
        carried_pallet = self.pallets[b.pallet_id] if b.pallet_id else None
        carried_deck = self.decks[carried_pallet.deck_id] if (carried_pallet and carried_pallet.deck_id) else None

        # PRIORITY 0: CONTINUE IN-FLIGHT 2-FREE-DOCK EVICTION PLAN
        if self.eviction_plan is not None:
            self._advance_eviction_plan()
            return

        # PRIORITY 1: BRIDGE HOLDS A SHUFFLED DECK -> DELIVER OR STAGE
        if carried_deck is not None and carried_deck.shuffled:
            dest = self._resolve_delivery_destination(carried_deck)
            if dest is not None:
                if self._is_spoke_free_for_delivery(dest):
                    self._consume_receive_if_matches(dest)
                    self.spoke_lock[dest] = "DELIVER_OUT"
                    self._start_bridge_job("DELIVER_SPOKE", dest, "OFFER_DECK", f"Deliver {carried_deck.id}->{dest}")
                    return
                if self._is_spoke_holding_idle_empty_pallet(dest):
                    self._begin_two_free_dock_eviction(dest)
                    return
                return

            another_job_needs_bridge = len(self.pallet_call_queue) > 0 or len(self.send_queue) > 0
            if another_job_needs_bridge:
                dock = self._find_free_dock_for_temp_stage(None)
                if dock == "PARK":
                    self._start_bridge_job("PARK_PALLET", None, None, f"Stage shuffled {carried_deck.id} in PARK")
                    return
                if dock is not None:
                    self.spoke_lock[dock] = "TEMP_STAGE"
                    self._start_bridge_job("DELIVER_SPOKE", dock, "STAGE_TEMP", f"Stage shuffled {carried_deck.id} in {dock}")
                    return
            return

        # PRIORITY 2: BRIDGE HOLDS AN UNSHUFFLED DECK -> VAULT DROP / 1-PASS SWAP
        if carried_deck is not None and not carried_deck.shuffled:
            if v.state == "IDLE" and v.input_deck_id is None:
                self._start_bridge_job("VAULT_U_LOOP", None, None, f"Vault U-Loop drop {carried_deck.id}")
                return
            if abs(b.deg) > 0.1 or abs(b.s - X_IN_COMB) > 0.5 or abs(b.z_pal - Z_BRIDGE_LIFT) > 0.5:
                self._start_bridge_job("HOVER_VAULT_READY", None, None, f"Pre-stage {carried_deck.id} above airlock")
                return
            return

        # PRIORITY 3: BRIDGE HOLDS AN EMPTY PALLET -> CALL / PICKUP / PARK
        if carried_pallet is not None and carried_deck is None:
            for caller in list(self.pallet_call_queue):
                c_call = self.corners[caller]
                if c_call.state == "AWAITING_PALLET" and c_call.pallet_id is None and self.spoke_lock[caller] is None:
                    self.pallet_call_queue.remove(caller)
                    self.spoke_lock[caller] = "DELIVER_OUT"
                    self._start_bridge_job("DELIVER_SPOKE", caller, "SUPPLY_EMPTY_FOR_DROP", f"Supply {carried_pallet.id}->{caller}")
                    return

            if v.state == "IDLE" and v.input_deck_id is None and v.output_deck_id is not None:
                out_deck = self.decks[v.output_deck_id]
                dest = self._resolve_delivery_destination(out_deck)
                if dest is not None:
                    self._start_bridge_job("VAULT_U_LOOP", None, None, f"Vault pickup {out_deck.id} on {carried_pallet.id}")
                    return

            if self.park.pallet_id is None:
                self._start_bridge_job("PARK_PALLET", None, None, f"Park empty {carried_pallet.id} in PARK")
                return

            free_dock = self._find_free_dock_for_temp_stage("PARK")
            if free_dock is not None:
                self.spoke_lock[free_dock] = "DELIVER_OUT"
                intent = "SUPPLY_EMPTY_FOR_DROP" if self.corners[free_dock].state == "AWAITING_PALLET" else "RETURN_IDLE_EMPTY"
                if free_dock in self.pallet_call_queue:
                    self.pallet_call_queue.remove(free_dock)
                self._start_bridge_job("DELIVER_SPOKE", free_dock, intent, f"Stow empty {carried_pallet.id}->{free_dock}")
                return
            return

        # PRIORITY 4: BRIDGE IS EMPTY
        staged_dock = self._find_staged_shuffled_dock()
        if staged_dock is not None:
            pid = self.park.pallet_id if staged_dock == "PARK" else self.corners[staged_dock].pallet_id
            st_deck = self.decks[self.pallets[pid].deck_id]
            dest = self._resolve_delivery_destination(st_deck)
            if dest is not None:
                if staged_dock == "PARK":
                    self._start_bridge_job("FETCH_PARK", None, None, f"Fetch staged {st_deck.id} from PARK")
                    return
                if dest == staged_dock:
                    self._consume_receive_if_matches(dest)
                    c = self.corners[staged_dock]
                    self.spoke_lock[staged_dock] = "DELIVER_OUT"
                    c.outbound_intent = "OFFER_DECK"
                    c.sled_motion = MotionSegment.create(c.sled_r, R_STATION, 550.0, 2158.0, 0.20)
                    c.state = "TRANSIT_OUTWARD"
                    c.state_time = 0.0
                    self.staged_self_offer_count += 1
                    return
                self.spoke_lock[staged_dock] = "FETCH_IN"
                self._start_bridge_job("FETCH_SPOKE", staged_dock, None, f"Fetch staged {st_deck.id} from {staged_dock}")
                return

        if (
            not self.send_queue
            and self.receive_queue
            and self.park.pallet_id is None
            and self._has_pending_or_incoming_send()
            and (v.output_deck_id is not None or v.shuffling_deck_id is not None)
        ):
            next_dest = self.receive_queue[0]
            if self._is_spoke_holding_idle_empty_pallet(next_dest):
                self.spoke_lock[next_dest] = "EVACUATE_EMPTY"
                self._start_bridge_job("FETCH_SPOKE", next_dest, None, f"Pre-clear empty pallet from {next_dest}")
                return

        if (
            v.state == "IDLE"
            and v.input_deck_id is None
            and v.output_deck_id is not None
            and not self._has_pending_or_incoming_send()
        ):
            out_deck = self.decks[v.output_deck_id]
            dest = self._resolve_delivery_destination(out_deck)
            if dest is not None:
                if self._is_spoke_holding_idle_empty_pallet(dest):
                    self.direct_reuse_count += 1
                    self.spoke_lock[dest] = "EVACUATE_EMPTY"
                    self._start_bridge_job("FETCH_SPOKE", dest, None, f"Direct reuse {dest} empty pallet")
                    return
                if self.park.pallet_id is not None and self.pallets[self.park.pallet_id].deck_id is None:
                    self._start_bridge_job("FETCH_PARK", None, None, f"Fetch empty PARK pallet for {dest}")
                    return
                donor = self._find_idle_empty_pallet_spoke(dest)
                if donor is not None:
                    self.spoke_lock[donor] = "EVACUATE_EMPTY"
                    self._start_bridge_job("FETCH_SPOKE", donor, None, f"Fetch empty {donor} pallet for {dest}")
                    return

        if self.send_queue:
            src = self.send_queue[0]
            c = self.corners[src]
            if c.state == "WAITING_AT_GATE" and c.pallet_id is not None and self.spoke_lock[src] is None:
                can_pre_stage = (v.state != "IDLE") and (len(self.pallet_call_queue) == 0)
                if (v.state == "IDLE" and v.input_deck_id is None) or can_pre_stage:
                    self.send_queue.pop(0)
                    self.spoke_lock[src] = "FETCH_IN"
                    self._start_bridge_job("FETCH_SPOKE", src, None, f"Fetch send {src}")
                    return

        if self.pallet_call_queue:
            if self.park.pallet_id is not None and self.pallets[self.park.pallet_id].deck_id is None:
                self._start_bridge_job("FETCH_PARK", None, None, "Fetch PARK pallet for closed-cap caller")
                return
            donor = self._find_idle_empty_pallet_spoke(self.pallet_call_queue[0])
            if donor is not None:
                self.spoke_lock[donor] = "EVACUATE_EMPTY"
                self._start_bridge_job("FETCH_SPOKE", donor, None, f"Fetch {donor} pallet for closed-cap caller")
                return

        if (
            v.state in ("ENGAGING_PLOW", "UNLOADING", "STAGING_OUTPUT")
            and not self._has_pending_or_incoming_send()
            and v.shuffling_deck_id is not None
        ):
            dest = self._resolve_delivery_destination(self.decks[v.shuffling_deck_id])
            if dest is not None:
                if self._is_spoke_holding_idle_empty_pallet(dest):
                    self.direct_reuse_count += 1
                    self.spoke_lock[dest] = "EVACUATE_EMPTY"
                    self._start_bridge_job("FETCH_SPOKE", dest, None, f"Pre-fetch {dest} empty pallet")
                    return
                if self.park.pallet_id is not None and self.pallets[self.park.pallet_id].deck_id is None:
                    self._start_bridge_job("FETCH_PARK", None, None, "Pre-fetch PARK empty pallet")
                    return

    def _begin_two_free_dock_eviction(self, dest: str) -> None:
        temp_dock, reloc_dock = self._get_free_docks_for_eviction(dest)
        if temp_dock is None or reloc_dock is None:
            return
        self.eviction_count += 1
        self._consume_receive_if_matches(dest)
        self.spoke_lock[dest] = "EVACUATE_EMPTY"
        if temp_dock != "PARK":
            self.spoke_lock[temp_dock] = "TEMP_STAGE"
        if reloc_dock != "PARK":
            self.spoke_lock[reloc_dock] = "DELIVER_OUT"
        self.eviction_plan = EvictionPlan(
            target_corner=dest,
            temp_dock=temp_dock,
            reloc_dock=reloc_dock,
            phase="PARK_LOADED",
        )
        self._advance_eviction_plan()

    def _advance_eviction_plan(self) -> None:
        plan = self.eviction_plan
        assert plan is not None

        if plan.phase == "PARK_LOADED":
            plan.phase = "EVAC_TARGET_EMPTY"
            if plan.temp_dock == "PARK":
                self._start_bridge_job("PARK_PALLET", None, None, f"Evict({plan.target_corner}): park loaded in PARK")
            else:
                self._start_bridge_job("DELIVER_SPOKE", plan.temp_dock, "STAGE_TEMP", f"Evict({plan.target_corner}): stage loaded in {plan.temp_dock}")
            return

        if plan.phase == "EVAC_TARGET_EMPTY":
            plan.phase = "RELOCATE_EMPTY"
            self._start_bridge_job("FETCH_SPOKE", plan.target_corner, None, f"Evict({plan.target_corner}): fetch empty pallet")
            return

        if plan.phase == "RELOCATE_EMPTY":
            plan.phase = "RETRIEVE_LOADED"
            if plan.reloc_dock == "PARK":
                self._start_bridge_job("PARK_PALLET", None, None, f"Evict({plan.target_corner}): move empty->PARK")
            else:
                intent = "SUPPLY_EMPTY_FOR_DROP" if self.corners[plan.reloc_dock].state == "AWAITING_PALLET" else "RETURN_IDLE_EMPTY"
                if plan.reloc_dock in self.pallet_call_queue:
                    self.pallet_call_queue.remove(plan.reloc_dock)
                self._start_bridge_job("DELIVER_SPOKE", plan.reloc_dock, intent, f"Evict({plan.target_corner}): move empty->{plan.reloc_dock}")
            return

        if plan.phase == "RETRIEVE_LOADED":
            if plan.temp_dock != "PARK" and self.corners[plan.temp_dock].state != "STAGED_CLOSED_AT_WAIT":
                return
            plan.phase = "DELIVER_LOADED"
            if plan.temp_dock == "PARK":
                self._start_bridge_job("FETCH_PARK", None, None, f"Evict({plan.target_corner}): retrieve loaded from PARK")
            else:
                self._start_bridge_job("FETCH_SPOKE", plan.temp_dock, None, f"Evict({plan.target_corner}): retrieve loaded from {plan.temp_dock}")
            return

        if plan.phase == "DELIVER_LOADED":
            dest = plan.target_corner
            if self.corners[dest].state != "CLOSED_IDLE":
                return
            if plan.temp_dock != "PARK" and self.spoke_lock[plan.temp_dock] == "TEMP_STAGE" and self.corners[plan.temp_dock].state == "CLOSED_IDLE":
                self.spoke_lock[plan.temp_dock] = None
            self.eviction_plan = None
            self._consume_receive_if_matches(dest)
            self.spoke_lock[dest] = "DELIVER_OUT"
            self._start_bridge_job("DELIVER_SPOKE", dest, "OFFER_DECK", f"Evict({dest}): deliver shuffled deck!")
            return

    def _sync_attached_poses(self) -> None:
        for p in self.pallets.values():
            if p.location == "bridge":
                p.r = self.bridge.s
                p.deg = self.bridge.deg
                p.z = self.bridge.z_pal
            elif p.location == "park":
                p.r = R_DOCK
                p.deg = SPOKE_DEG["PARK"]
                p.z = Z_PAL_TRANSIT
            elif p.location == "spoke":
                c = self.corners[p.spoke_id]
                p.r = c.sled_r
                p.deg = SPOKE_DEG[p.spoke_id]
                p.z = max(Z_PAL_TRANSIT, c.lift_z_bot) if c.sled_r > R_STATION - 0.5 else Z_PAL_TRANSIT

        for d in self.decks.values():
            if not d.present:
                continue
            if d.location in ("pallet", "table_proud"):
                p = self.pallets[d.pallet_id]
                d.r, d.deg, d.z = p.r, p.deg, p.z + PALLET_H
                d.world_x, d.world_y, d.world_z = polar_to_xyz(d.r, d.deg, d.z)
            elif d.location == "table_on_cap":
                d.r, d.deg, d.z = R_STATION, SPOKE_DEG[d.corner_id], Z_TOP
                d.world_x, d.world_y, d.world_z = polar_to_xyz(d.r, d.deg, d.z)
            elif d.location == "hand_hover":
                c = self.corners[d.corner_id]
                d.r, d.deg, d.z = R_STATION, SPOKE_DEG[d.corner_id], c.hand_z
                d.world_x, d.world_y, d.world_z = polar_to_xyz(d.r, d.deg, d.z)
            elif d.location == "input_comb":
                d.world_x, d.world_y, d.world_z = (X_IN_COMB, 0.0, self.vault.input_comb_z)
            elif d.location == "shuffling":
                d.world_x, d.world_y, d.world_z = self.vault.shuffle_com_xyz
            elif d.location == "output_comb":
                d.world_x, d.world_y, d.world_z = (X_OUT_COMB, 0.0, self.vault.output_comb_z)

    def _check_substep_interlocks(self, prev_theta: float, prev_drum: float, dt: float) -> None:
        b = self.bridge
        if abs(b.deg - prev_theta) > 1e-6:
            if abs(b.s) > 66.0:
                self.substep_violations.append(f"t={self.sim_time:.3f}: Bridge theta moved while |s|={abs(b.s):.2f} > 66")
            if b.z_pal < 668.0:
                self.substep_violations.append(f"t={self.sim_time:.3f}: Bridge theta moved while zPal={b.z_pal:.2f} < 668")
            vr = max_bridge_vertex_r(b.s)
            self.max_bridge_rot_r = max(self.max_bridge_rot_r, vr)
            if vr > 170.0:
                self.substep_violations.append(f"t={self.sim_time:.3f}: Bridge vertex R={vr:.2f} > 170 mm bore")
        if b.deg < -135.001 or b.deg > 135.001:
            self.substep_violations.append(f"t={self.sim_time:.3f}: Bridge deg={b.deg:.2f} exceeded +-135 ribbon limit")

        if b.z_pal < 668.0:
            if abs(b.deg) >= 0.5:
                self.substep_violations.append(f"t={self.sim_time:.3f}: zPal={b.z_pal:.2f}<668 with |theta|={abs(b.deg):.2f}")
            if self.airlock.open_mm < 58.0:
                self.substep_violations.append(f"t={self.sim_time:.3f}: zPal={b.z_pal:.2f}<668 with airlock={self.airlock.open_mm:.2f}<58")
            if self.vault.pick_bail_open * PICK_BAIL_MAX_DEG < 30.0:
                self.substep_violations.append(f"t={self.sim_time:.3f}: zPal={b.z_pal:.2f}<668 with pickBail={self.vault.pick_bail_open*PICK_BAIL_MAX_DEG:.2f}<30")

        for cid, c in self.corners.items():
            if c.sled_r < 294.0 and c.swing_gate_open < 0.88:
                self.substep_violations.append(
                    f"t={self.sim_time:.3f}: Spoke {cid} sledR={c.sled_r:.2f}<294 with gate={c.swing_gate_open:.3f}<0.88"
                )
            if c.lift_z_bot > 672.0 and c.cap_r < 114.5:
                self.substep_violations.append(
                    f"t={self.sim_time:.3f}: Corner {cid} liftZBot={c.lift_z_bot:.2f}>672 with capR={c.cap_r:.2f}<114.5"
                )

        if self.vault.state != "IDLE" and (self.airlock.open_mm > 0.1 or b.z_pal < 668.0):
            self.substep_violations.append(
                f"t={self.sim_time:.3f}: Vault active ({self.vault.state}) with airlock={self.airlock.open_mm:.2f}, zPal={b.z_pal:.2f}"
            )

        omega = abs(self.vault.drum_angle_rad - prev_drum) / dt
        self.max_drum_omega = max(self.max_drum_omega, omega)
        max_allowed_omega = 300.0 if self.speed_profile == "GAME_4X" else (150.0 if self.speed_profile == "GAME_2X" else 80.0)
        if omega > max_allowed_omega:
            self.substep_violations.append(
                f"t={self.sim_time:.3f}: Drum omega={omega:.2f} rad/s > {max_allowed_omega}"
            )


# =============================================================================
# 5. INVARIANT 1..5 CHECKER AT EVERY 50 ms STEP + 500-SCENARIO FUZZ HARNESS
# =============================================================================

def verify_50ms_snapshot(
    m: SubwayMachine,
    prev_pallets: Dict[str, Tuple[float, float, float]],
    prev_decks: Dict[str, Tuple[float, float, float]],
    prev_sleds: Dict[str, float],
    prev_drum: float,
    dt_50ms: float,
    stats: Dict[str, float],
) -> List[str]:
    errs: List[str] = []
    scale = SPEED_PROFILES[m.speed_profile]["subwayScale"]
    v_max_pallet = 700.0 * scale
    max_step_pallet = v_max_pallet * dt_50ms + 0.5
    max_step_deck = v_max_pallet * dt_50ms + 0.5

    # INVARIANT 1: Zero Pallet Teleportation (+ Sled Continuity)
    for pid, p in m.pallets.items():
        pos = polar_to_xyz(p.r, p.deg, p.z)
        if pid in prev_pallets:
            jump = math.dist(pos, prev_pallets[pid])
            stats["max_pallet_50ms_mm"] = max(stats["max_pallet_50ms_mm"], jump)
            if jump > max_step_pallet:
                errs.append(f"INV1: Pallet {pid} jumped {jump:.2f} mm > {max_step_pallet:.2f} mm at t={m.sim_time:.2f}")
        prev_pallets[pid] = pos

    for cid, c in m.corners.items():
        if cid in prev_sleds:
            sj = abs(c.sled_r - prev_sleds[cid])
            stats["max_sled_50ms_mm"] = max(stats["max_sled_50ms_mm"], sj)
            if sj > max_step_pallet:
                errs.append(f"INV1: Sled {cid} jumped {sj:.2f} mm > {max_step_pallet:.2f} mm at t={m.sim_time:.2f}")
        prev_sleds[cid] = c.sled_r

    # INVARIANT 2: 100% Pallet Conservation & Mutual Exclusion
    if set(m.pallets.keys()) != {"P0", "P1", "P2", "P3"}:
        errs.append(f"INV2: Pallet set corrupted: {set(m.pallets.keys())}")
    carriers = []
    for pid, p in m.pallets.items():
        if p.location == "bridge":
            carriers.append("BRIDGE")
            if m.bridge.pallet_id != pid:
                errs.append(f"INV2: Bridge back-pointer mismatch ({m.bridge.pallet_id} != {pid})")
        elif p.location == "park":
            carriers.append("PARK")
            if m.park.pallet_id != pid:
                errs.append(f"INV2: Park back-pointer mismatch ({m.park.pallet_id} != {pid})")
        elif p.location == "spoke":
            assert p.spoke_id in CORNERS
            carriers.append(p.spoke_id)
            if m.corners[p.spoke_id].pallet_id != pid:
                errs.append(f"INV2: Spoke {p.spoke_id} back-pointer mismatch")
        else:
            errs.append(f"INV2: Invalid pallet location {p.location}")
    if len(set(carriers)) != 4:
        errs.append(f"INV2: Duplicate pallet carrier! carriers={carriers}")

    owned_back = []
    if m.bridge.pallet_id:
        owned_back.append(m.bridge.pallet_id)
    if m.park.pallet_id:
        owned_back.append(m.park.pallet_id)
    for c in m.corners.values():
        if c.pallet_id:
            owned_back.append(c.pallet_id)
    if sorted(owned_back) != ["P0", "P1", "P2", "P3"]:
        errs.append(f"INV2: Back-pointer pallet conservation failed: {owned_back}")

    # INVARIANT 3/5: Hard Mechanical Interlocks (from 120 Hz substep audit)
    if m.substep_violations:
        errs.extend([f"INV3/5: {v}" for v in m.substep_violations[:5]])
        m.substep_violations.clear()

    # INVARIANT 4: 100% Deck Conservation & Continuity
    for did, d in m.decks.items():
        if not d.present:
            continue
        owners = 0
        if d.location in ("pallet", "table_proud"):
            if d.pallet_id and m.pallets[d.pallet_id].deck_id == did:
                owners += 1
        if d.location in ("table_on_cap", "hand_hover"):
            if d.corner_id and m.corners[d.corner_id].table_deck_id == did:
                owners += 1
        if d.location == "input_comb":
            if m.vault.input_deck_id == did:
                owners += 1
        if d.location == "shuffling":
            if m.vault.shuffling_deck_id == did:
                owners += 1
        if d.location == "output_comb":
            if m.vault.output_deck_id == did:
                owners += 1
        if owners != 1:
            errs.append(f"INV4: Deck {did} owner count={owners} (loc={d.location}, pal={d.pallet_id}, c={d.corner_id})")

        pos = (d.world_x, d.world_y, d.world_z)
        if did in prev_decks:
            dj = math.dist(pos, prev_decks[did])
            stats["max_deck_50ms_mm"] = max(stats["max_deck_50ms_mm"], dj)
            if dj > max_step_deck:
                errs.append(f"INV4: Deck {did} jumped {dj:.2f} mm > {max_step_deck:.2f} mm (loc={d.location}) at t={m.sim_time:.2f}")
        prev_decks[did] = pos

    # INVARIANT 5: Drum 50 ms step continuity
    d_ang = abs(m.vault.drum_angle_rad - prev_drum)
    stats["max_drum_50ms_rad"] = max(stats["max_drum_50ms_rad"], d_ang)

    return errs


def run_single_fuzz_scenario(idx: int) -> Tuple[bool, str, Dict[str, float]]:
    rng = random.Random(10000 + idx * 97)
    stats = {
        "max_pallet_50ms_mm": 0.0,
        "max_sled_50ms_mm": 0.0,
        "max_deck_50ms_mm": 0.0,
        "max_drum_50ms_rad": 0.0,
        "clicks": 0,
        "shuffles": 0,
        "evictions": 0,
        "direct_reuses": 0,
        "staged_self_offers": 0,
        "ticks_50ms": 0,
    }

    bucket = idx % 10
    if bucket in (0, 1):
        scenario, policy, solo_cap = "pitch", "MANUAL_RECEIVE", False
    elif bucket in (2, 3, 4):
        scenario, policy, solo_cap = "nerts", "MANUAL_RECEIVE", False
    elif bucket in (5, 6):
        scenario, policy, solo_cap = "nerts", "AUTO_RETURN_OWNER", False
    elif bucket == 7:
        scenario, policy, solo_cap = "solo", "MANUAL_RECEIVE", False
    elif bucket == 8:
        scenario, policy, solo_cap = "solo", "MANUAL_RECEIVE", True
    else:
        scenario, policy, solo_cap = "pitch", "AUTO_RETURN_OWNER", False

    speed = rng.choice(["GAME_1X", "GAME_2X", "GAME_4X"])
    m = SubwayMachine(seed=5000 + idx)
    m.load_scenario(scenario, delivery_policy=policy, speed_profile=speed, solo_on_cap=solo_cap)

    click_schedule: List[Tuple[float, str, str]] = []

    if idx % 20 == 0:
        # Rapid 4-corner concurrent chaos burst (< 0.4 s) + double clicks + out-of-order receives
        order = list(CORNERS)
        rng.shuffle(order)
        t_cur = 0.05
        for cid in order:
            click_schedule.append((t_cur, "click", cid))
            click_schedule.append((t_cur + 0.05, "click", cid))
            t_cur += rng.uniform(0.05, 0.15)
        recv_order = list(CORNERS)
        rng.shuffle(recv_order)
        for cid in recv_order:
            t_cur += rng.uniform(0.2, 1.5)
            click_schedule.append((t_cur, "receive", cid))
    elif idx % 20 == 1:
        # Receive-before-send + cancel + re-queue + send-during-shuffle
        c1, c2 = rng.sample(CORNERS, 2)
        click_schedule.append((0.05, "receive", c1))
        click_schedule.append((0.20, "receive", c2))
        click_schedule.append((0.40, "click", c1))
        click_schedule.append((0.55, "click", "SE"))
        click_schedule.append((1.20, "receive", "SE"))
        click_schedule.append((3.00, "click", c2))
    elif idx % 20 == 2:
        # Play-hand & Cut ritual + AWAITING_PALLET stress test
        click_schedule.append((0.05, "cut", "SE"))
        click_schedule.append((1.60, "play_hand", "SE"))
        click_schedule.append((3.20, "click", "NW"))
        click_schedule.append((3.80, "click", "SE"))
        click_schedule.append((5.50, "receive", "SW"))
    elif idx % 20 == 3:
        # Explicit Case 5c 2-free-dock eviction trigger: send SE (lifts Cobalt onto Bridge), then request NW (holds empty P2!)
        click_schedule.append((0.05, "click", "SE"))
        click_schedule.append((2.80, "receive", "NW"))
        click_schedule.append((3.50, "receive", "SW"))
    elif idx % 20 == 4:
        # Full 4-deck Nerts saturation: send all 4 decks FIRST with 0 receives so decks stage in PARK & spokes,
        # then summon them back in shuffled order (exercising STAGED_CLOSED_AT_WAIT self-offer & retrieval!)
        order = list(CORNERS)
        rng.shuffle(order)
        for j, cid in enumerate(order):
            click_schedule.append((0.05 + j * 0.18, "click", cid))
        recv_order = list(CORNERS)
        rng.shuffle(recv_order)
        base_t = 14.0 if speed == "GAME_4X" else (24.0 if speed == "GAME_2X" else 42.0)
        for j, cid in enumerate(recv_order):
            click_schedule.append((base_t + j * 0.4, "receive", cid))
    else:
        n_events = rng.randint(6, 16)
        t_cur = rng.uniform(0.0, 0.3)
        for _ in range(n_events):
            cid = rng.choice(CORNERS)
            r = rng.random()
            if r < 0.72:
                act = "click"
            elif r < 0.86:
                act = "receive"
            elif r < 0.94:
                act = "play_hand"
            else:
                act = "cut"
            click_schedule.append((t_cur, act, cid))
            t_cur += rng.uniform(0.05, 2.2)

    click_schedule.sort(key=lambda x: x[0])

    dt_50ms = 0.050
    prev_pallets: Dict[str, Tuple[float, float, float]] = {
        pid: polar_to_xyz(p.r, p.deg, p.z) for pid, p in m.pallets.items()
    }
    prev_decks: Dict[str, Tuple[float, float, float]] = {
        did: (d.world_x, d.world_y, d.world_z) for did, d in m.decks.items() if d.present
    }
    prev_sleds: Dict[str, float] = {cid: c.sled_r for cid, c in m.corners.items()}
    prev_drum = m.vault.drum_angle_rad

    ev_ptr = 0
    t_end_events = (click_schedule[-1][0] if click_schedule else 0.0) + 2.0
    max_horizon = t_end_events + 120.0

    while m.sim_time < max_horizon:
        while ev_ptr < len(click_schedule) and click_schedule[ev_ptr][0] <= m.sim_time + 1e-6:
            _, act, cid = click_schedule[ev_ptr]
            ev_ptr += 1
            stats["clicks"] += 1
            if act == "click":
                m.click_corner(cid)
            elif act == "receive":
                m.request_receive_at_corner(cid)
            elif act == "play_hand":
                m.play_hand(cid)
            elif act == "cut":
                m.cut_deck(cid)

        # After all random clicks finish, if receive_queue waits on decks still idle on tabletop, send them
        # so we verify EVERY fulfillable queued receive completes in bounded time!
        if ev_ptr >= len(click_schedule) and m.sim_time >= t_end_events and m.receive_queue:
            in_machine = sum(
                1 for d in m.decks.values()
                if d.present and d.location not in ("table_proud", "table_on_cap", "hand_hover")
            )
            if in_machine < len(m.receive_queue):
                for cid in CORNERS:
                    if in_machine >= len(m.receive_queue):
                        break
                    if m.get_tabletop_deck_at(cid) is not None and m.corners[cid].state in ("OFFERED_PROUD", "CLOSED_IDLE"):
                        ok, _ = m.send_from_corner(cid)
                        if ok:
                            in_machine += 1

        m.step(dt_50ms)
        stats["ticks_50ms"] += 1
        errs = verify_50ms_snapshot(m, prev_pallets, prev_decks, prev_sleds, prev_drum, dt_50ms, stats)
        prev_drum = m.vault.drum_angle_rad
        if errs:
            return False, f"Scenario #{idx} ({scenario}/{policy}/{speed}) FAILED: {errs[0]}", stats

        if (
            ev_ptr >= len(click_schedule)
            and m.sim_time >= t_end_events
            and m.bridge.job_kind is None
            and m.vault.state == "IDLE"
            and m.vault.input_deck_id is None
            and not m.send_queue
            and not m.pallet_call_queue
            and m.eviction_plan is None
            and not m.receive_queue
            and all(
                c.state in ("CLOSED_IDLE", "OFFERED_PROUD", "STAGED_CLOSED_AT_WAIT")
                for c in m.corners.values()
            )
        ):
            break

    total_present = sum(1 for d in m.decks.values() if d.present)
    if m.send_queue:
        return False, f"Scenario #{idx} DEADLOCK: send_queue not drained: {m.send_queue}", stats
    if m.pallet_call_queue:
        return False, f"Scenario #{idx} DEADLOCK: pallet_call_queue not drained: {m.pallet_call_queue}", stats
    if m.eviction_plan is not None:
        return False, f"Scenario #{idx} DEADLOCK: eviction_plan stuck in {m.eviction_plan}", stats
    if m.vault.state != "IDLE" or m.vault.input_deck_id is not None:
        return False, f"Scenario #{idx} DEADLOCK: vault stuck in {m.vault.state}", stats
    if m.receive_queue and len(m.receive_queue) <= total_present:
        return False, (
            f"Scenario #{idx} ({scenario}/{policy}/{speed}) DEADLOCK: fulfillable receive_queue={m.receive_queue}! "
            f"bridge={m.bridge.job_kind}/{m.bridge.pallet_id}, park={m.park.pallet_id}, "
            f"vault_out={m.vault.output_deck_id}, corners={[(c.id, c.state, c.pallet_id, m.spoke_lock[c.id]) for c in m.corners.values()]}"
        ), stats

    stats["shuffles"] = m.hands_shuffled
    stats["evictions"] = m.eviction_count
    stats["direct_reuses"] = m.direct_reuse_count
    stats["staged_self_offers"] = m.staged_self_offer_count
    stats["one_pass_swaps"] = m.one_pass_swap_count
    stats["max_handoff_jump_mm"] = m.max_handoff_jump_mm
    stats["max_bridge_rot_r"] = m.max_bridge_rot_r
    stats["max_drum_omega"] = m.max_drum_omega
    stats["max_drum_transition_snap"] = m.max_drum_transition_snap
    return True, "PASS", stats


# =============================================================================
# 6b. SHOWCASE CLOSED-LOOP VERIFICATION (Pitch 2-Hand, Nerts 4-Deck, Service Pull)
# =============================================================================

def verify_showcase_closed_loops() -> Tuple[bool, Dict[str, str]]:
    results: Dict[str, str] = {}
    all_ok = True

    # 1. Pitch 2-Deck 2-Hand Symmetric Closed Loop (SE -> NE, then NE -> SE)
    m = SubwayMachine(seed=101)
    m.load_scenario("pitch", delivery_policy="MANUAL_RECEIVE", speed_profile="GAME_2X")
    m.request_receive_at_corner("NE")
    m.send_from_corner("SE")
    hand2_fired = False
    for _ in range(1200):  # up to 60 s
        m.step(0.05)
        if not hand2_fired and m.corners["NE"].state == "OFFERED_PROUD" and m.vault.output_deck_id == "SE" and m.bridge.job_kind is None:
            m.request_receive_at_corner("SE")
            m.send_from_corner("NE")
            hand2_fired = True
        if (
            hand2_fired
            and m.corners["SE"].state == "OFFERED_PROUD"
            and m.vault.output_deck_id == "NE"
            and m.bridge.job_kind is None
            and m.vault.state == "IDLE"
        ):
            break
    ok_pitch = (
        hand2_fired
        and m.hands_shuffled == 2
        and m.one_pass_swap_count == 2
        and len(m.substep_violations) == 0
        and m.corners["SE"].state == "OFFERED_PROUD"
        and m.pallets[m.corners["SE"].pallet_id].deck_id == "SE"
        and m.vault.output_deck_id == "NE"
        and m.park.pallet_id is not None
    )
    results["pitch_2deck_2hand_closed"] = f"{'PASS' if ok_pitch else 'FAIL'} (t={m.sim_time:.2f}s, shuffles={m.hands_shuffled}, 1pass_swaps={m.one_pass_swap_count}, violations={len(m.substep_violations)})"
    all_ok = all_ok and ok_pitch

    # 2. Nerts 4-Deck Rapid-Fire Pipelined Closed Loop (NW -> NE -> SW -> SE)
    m2 = SubwayMachine(seed=202)
    m2.load_scenario("nerts", delivery_policy="AUTO_RETURN_OWNER", speed_profile="GAME_4X")
    park_used = False
    for idx_c, cid in enumerate(("NW", "NE", "SW", "SE")):
        m2.send_from_corner(cid)
        m2.step(0.15)
    for _ in range(1200):
        m2.step(0.05)
        if m2.park.pallet_id is not None:
            park_used = True
        if (
            m2.hands_shuffled == 4
            and m2.bridge.job_kind is None
            and m2.vault.state == "IDLE"
            and all(m2.corners[c].state == "OFFERED_PROUD" for c in CORNERS)
        ):
            break
    owners_match = all(
        m2.corners[c].pallet_id is not None and m2.pallets[m2.corners[c].pallet_id].deck_id == c
        for c in CORNERS
    )
    ok_nerts = park_used and owners_match and m2.hands_shuffled == 4 and len(m2.substep_violations) == 0
    results["nerts_4deck_closed"] = f"{'PASS' if ok_nerts else 'FAIL'} (t={m2.sim_time:.2f}s, park_used={park_used}, owners_match={owners_match}, violations={len(m2.substep_violations)})"
    all_ok = all_ok and ok_nerts

    # 3. 5-Sec Service Pull 2-Stage Bezier East Door Detach & Clamshell Clear Proof (Report 02 §5.1)
    min_stave_clear = 9999.0
    lintel_ok = True
    for i in range(1001):
        u = i / 1000.0
        door_detach = smootherstep(0.14, 0.21, u) - smootherstep(0.92, 0.96, u)
        door_park = smootherstep(0.21, 0.30, u) - smootherstep(0.86, 0.92, u)
        core_dx = 6.0 * smootherstep(0.30, 0.36, u) + 369.0 * smootherstep(0.36, 0.50, u) - 375.0 * smootherstep(0.74, 0.86, u)
        clamshell_deg = 75.0 * (smootherstep(0.50, 0.60, u) - smootherstep(0.66, 0.74, u))
        if clamshell_deg > 0.1 and core_dx < 374.0:
            lintel_ok = False
        if door_park <= 0.0:
            dx, dy, rot_z = 40.0 * door_detach, 0.0, 0.0
        else:
            t = door_park
            omt = 1.0 - t
            dx = omt**3 * 40.0 + 3 * omt**2 * t * 115.0 + 3 * omt * t**2 * 135.0 + t**3 * 135.0
            dy = 3 * omt * t**2 * 165.0 + t**3 * 245.0
            rot_z = 0.58 * t
        if door_park > 1e-4:
            # Check inner door arc (R=208, theta in [-35,+35 deg]) clears fixed R=232 oak staves!
            for a_deg in (-35.0, -20.0, 0.0, 20.0, 35.0):
                ar = math.radians(a_deg)
                lx, ly = 208.0 * math.cos(ar), 208.0 * math.sin(ar)
                wx = dx + lx * math.cos(rot_z) - ly * math.sin(rot_z)
                wy = dy + lx * math.sin(rot_z) + ly * math.cos(rot_z)
                min_stave_clear = min(min_stave_clear, math.hypot(wx, wy) - 232.0)
    ok_pull = lintel_ok and min_stave_clear >= 9.0
    results["service_pull_5sec_closed"] = f"{'PASS' if ok_pull else 'FAIL'} (min_stave_clear=+{min_stave_clear:.2f} mm, lintel_ok={lintel_ok})"
    all_ok = all_ok and ok_pull

    return all_ok, results


# =============================================================================
# 6. INVARIANT 5 ANALYTICAL SPLINE & INVARIANT 6 SEATED POV CAMERA VERIFICATION
# =============================================================================

def verify_analytical_drum_kinematics() -> Tuple[bool, Dict[str, float]]:
    max_peel_pos_err = 0.0
    max_peel_rot_err = 0.0
    max_unload_pos_err = 0.0

    px, pz, prot = eval_peel_spline(L_TOT)
    for s in range(54):
        a_s = ((s + 0.5) / 54.0) * 2.0 * math.pi
        theta_d = slot_align_angle(s)
        phi_world = a_s - theta_d
        sx = DRUM_CX + R_SLOT_CARD * math.cos(phi_world)
        sz = DRUM_CZ + R_SLOT_CARD * math.sin(phi_world)
        srot = math.pi - phi_world
        max_peel_pos_err = max(max_peel_pos_err, math.hypot(px - sx, pz - sz))
        max_peel_rot_err = max(max_peel_rot_err, abs(wrap_pi(prot - srot)))

    theta_end = slot_align_angle(17)
    for s in range(54):
        a_s = ((s + 0.5) / 54.0) * 2.0 * math.pi
        trig = mod_2pi(math.pi - (a_s - theta_end))
        theta_at_trig = theta_end - trig
        phi_world = a_s - theta_at_trig
        sx = DRUM_CX + R_SLOT_CARD * math.cos(phi_world)
        sz = DRUM_CZ + R_SLOT_CARD * math.sin(phi_world)
        max_unload_pos_err = max(max_unload_pos_err, math.hypot(sx - (DRUM_CX - R_SLOT_CARD), sz - DRUM_CZ))

    ok = max_peel_pos_err < 1e-6 and max_peel_rot_err < 1e-6 and max_unload_pos_err < 1e-6
    return ok, {
        "max_peel_pos_err_mm": max_peel_pos_err,
        "max_peel_rot_err_rad": max_peel_rot_err,
        "max_unload_pos_err_mm": max_unload_pos_err,
        "phi_entry_deg": round(math.degrees(PHI_ENTRY), 5),
        "r_exit_mm": round(R_EXIT, 4),
    }


def verify_cameras_invariant_6() -> Tuple[bool, List[str], Dict[str, Dict[str, float]]]:
    ROOM_EAST = 1930.0
    ROOM_NORTH = 1892.0
    ROOM_WEST = -2146.0
    ROOM_WEST_COUNTER = -2040.0

    seated_cams = {
        "south": {"pos": (0.0, -1120.0, 1190.0), "target": (0.0, 20.0, 710.0), "fov": 48.0},
        "east":  {"pos": (1120.0, 0.0, 1190.0),  "target": (-20.0, 0.0, 710.0), "fov": 48.0},
        "north": {"pos": (0.0, 1120.0, 1190.0),  "target": (0.0, -20.0, 710.0), "fov": 48.0},
        "west":  {"pos": (-1120.0, 0.0, 1190.0), "target": (20.0, 0.0, 710.0), "fov": 48.0},
    }
    studio_cams = {
        "hero":    {"pos": (1560.0, -2020.0, 1460.0), "target": (0.0, 0.0, 475.0), "fov": 36.0},
        "xray":    {"pos": (1180.0, -1180.0, 2240.0), "target": (0.0, 0.0, 560.0), "fov": 38.0},
        "vault":   {"pos": (520.0, -1040.0, 465.0),   "target": (25.0, 0.0, 425.0), "fov": 34.0},
        "corner":  {"pos": (685.0, -745.0, 1015.0),   "target": (343.0, -343.0, 755.0), "fov": 34.0},
        "explode": {"pos": (1700.0, -2840.0, 1980.0), "target": (40.0, 0.0, 950.0), "fov": 38.0},
        "pull":    {"pos": (740.0, -1260.0, 560.0),   "target": (215.0, 0.0, 440.0), "fov": 36.0},
    }

    errs: List[str] = []
    report: Dict[str, Dict[str, float]] = {}

    for name, cfg in {**seated_cams, **studio_cams}.items():
        px, py, pz = cfg["pos"]
        east_clear = ROOM_EAST - px
        north_clear = ROOM_NORTH - py
        west_clear = px - ROOM_WEST
        west_counter_clear = px - ROOM_WEST_COUNTER
        report[name] = {
            "east_clear_mm": round(east_clear, 1),
            "north_clear_mm": round(north_clear, 1),
            "west_clear_mm": round(west_clear, 1),
            "west_counter_clear_mm": round(west_counter_clear, 1),
        }
        if east_clear <= 100.0:
            errs.append(f"CAM {name}: East wall clearance {east_clear:.1f} mm <= 100 mm")
        if north_clear <= 100.0:
            errs.append(f"CAM {name}: North patio clearance {north_clear:.1f} mm <= 100 mm")
        if west_clear <= 100.0:
            errs.append(f"CAM {name}: West island clearance {west_clear:.1f} mm <= 100 mm")
        if name in seated_cams and west_counter_clear <= 100.0:
            errs.append(f"CAM {name}: West countertop clearance {west_counter_clear:.1f} mm <= 100 mm")

    def project_point(pos, target, fov_deg, w, h, pt):
        fx, fy, fz = target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]
        fl = math.sqrt(fx * fx + fy * fy + fz * fz)
        fx, fy, fz = fx / fl, fy / fl, fz / fl
        rx, ry, rz = fy, -fx, 0.0
        rl = math.hypot(rx, ry)
        rx, ry = rx / rl, ry / rl
        ux = ry * fz - rz * fy
        uy = rz * fx - rx * fz
        uz = rx * fy - ry * fx

        dx, dy, dz = pt[0] - pos[0], pt[1] - pos[1], pt[2] - pos[2]
        cx = dx * rx + dy * ry + dz * rz
        cy = dx * ux + dy * uy + dz * uz
        cz = dx * fx + dy * fy + dz * fz
        aspect = w / h
        f_scale = 1.0 / math.tan(math.radians(fov_deg) * 0.5)
        ndc_x = (cx / cz) * (f_scale / aspect)
        ndc_y = (cy / cz) * f_scale
        sx = (ndc_x * 0.5 + 0.5) * w
        sy = (0.5 - ndc_y * 0.5) * h
        return sx, sy, cz

    for seat_name, cfg in seated_cams.items():
        for w, h, insp_w, dock_h, top_h in ((1440, 900, 220, 108, 60), (1280, 720, 208, 102, 58)):
            min_right_margin = 9999.0
            min_bot_margin = 9999.0
            min_top_margin = 9999.0
            for cid in CORNERS:
                rad = math.radians(SPOKE_DEG[cid])
                ca, sa = math.cos(rad), math.sin(rad)
                for lr in (-60.0, 60.0):
                    for lt in (-72.0, 72.0):
                        wx = (R_STATION + lr) * ca - lt * sa
                        wy = (R_STATION + lr) * sa + lt * ca
                        sx, sy, cz = project_point(cfg["pos"], cfg["target"], cfg["fov"], w, h, (wx, wy, Z_TOP + 0.25))
                        if cz <= 50.0 or sx < 0 or sx > w or sy < 0 or sy > h:
                            errs.append(f"CAM {seat_name} ({w}x{h}): bezel {cid} outside viewport ({sx:.1f}, {sy:.1f})")
                        min_right_margin = min(min_right_margin, (w - insp_w) - sx)
                        min_bot_margin = min(min_bot_margin, (h - dock_h) - sy)
                        min_top_margin = min(min_top_margin, sy - top_h)
            if min_right_margin < 0 or min_bot_margin < 0 or min_top_margin < 0:
                errs.append(
                    f"CAM {seat_name} ({w}x{h}): bezel overlapped HUD (R={min_right_margin:.1f}, B={min_bot_margin:.1f}, T={min_top_margin:.1f})"
                )
            if w == 1440:
                report[seat_name]["hud_clear_right_1440_px"] = round(min_right_margin, 1)
                report[seat_name]["hud_clear_bot_1440_px"] = round(min_bot_margin, 1)
                report[seat_name]["hud_clear_top_1440_px"] = round(min_top_margin, 1)
            else:
                report[seat_name]["hud_clear_right_1280_px"] = round(min_right_margin, 1)
                report[seat_name]["hud_clear_bot_1280_px"] = round(min_bot_margin, 1)
                report[seat_name]["hud_clear_top_1280_px"] = round(min_top_margin, 1)

    return len(errs) == 0, errs, report


def main() -> int:
    t0 = time.perf_counter()
    print("=" * 78)
    print("MARK 1 4-CORNER PALLET-SUBWAY — 500-SCENARIO FUZZ & INVARIANT VERIFIER")
    print("=" * 78)

    drum_ok, drum_metrics = verify_analytical_drum_kinematics()
    print(f"[INV-5 Analytical] Drum Spline/Unload Exactness: {'PASS' if drum_ok else 'FAIL'} — {drum_metrics}")

    cam_ok, cam_errs, cam_report = verify_cameras_invariant_6()
    print(f"[INV-6 Cameras]    Seated POV & Studio Walls/HUD: {'PASS' if cam_ok else 'FAIL'}")
    for k in ("south", "east", "north", "west"):
        print(f"   - {k:5s}: {cam_report[k]}")
    if cam_errs:
        for e in cam_errs:
            print(f"   ERROR: {e}")

    showcase_ok, showcase_res = verify_showcase_closed_loops()
    print(f"[Showcase Loops]   Closed-Loop Zero-Jump Proof:   {'PASS' if showcase_ok else 'FAIL'}")
    for k, v in showcase_res.items():
        print(f"   - {k:26s}: {v}")

    N_SCENARIOS = 500
    passed = 0
    failures: List[str] = []
    agg = {
        "total_50ms_steps": 0,
        "total_120hz_substeps": 0,
        "total_clicks": 0,
        "total_shuffles": 0,
        "total_evictions": 0,
        "total_direct_reuses": 0,
        "total_staged_self_offers": 0,
        "total_one_pass_swaps": 0,
        "max_pallet_50ms_mm": 0.0,
        "max_sled_50ms_mm": 0.0,
        "max_deck_50ms_mm": 0.0,
        "max_handoff_jump_mm": 0.0,
        "max_bridge_rot_r": 0.0,
        "max_drum_omega": 0.0,
        "max_drum_transition_snap_rad": 0.0,
    }

    for i in range(N_SCENARIOS):
        ok, msg, st = run_single_fuzz_scenario(i)
        if ok:
            passed += 1
            agg["total_50ms_steps"] += int(st["ticks_50ms"])
            agg["total_120hz_substeps"] += int(st["ticks_50ms"]) * 6
            agg["total_clicks"] += int(st["clicks"])
            agg["total_shuffles"] += int(st["shuffles"])
            agg["total_evictions"] += int(st["evictions"])
            agg["total_direct_reuses"] += int(st["direct_reuses"])
            agg["total_staged_self_offers"] += int(st["staged_self_offers"])
            agg["total_one_pass_swaps"] += int(st["one_pass_swaps"])
            agg["max_pallet_50ms_mm"] = max(agg["max_pallet_50ms_mm"], st["max_pallet_50ms_mm"])
            agg["max_sled_50ms_mm"] = max(agg["max_sled_50ms_mm"], st["max_sled_50ms_mm"])
            agg["max_deck_50ms_mm"] = max(agg["max_deck_50ms_mm"], st["max_deck_50ms_mm"])
            agg["max_handoff_jump_mm"] = max(agg["max_handoff_jump_mm"], st["max_handoff_jump_mm"])
            agg["max_bridge_rot_r"] = max(agg["max_bridge_rot_r"], st["max_bridge_rot_r"])
            agg["max_drum_omega"] = max(agg["max_drum_omega"], st["max_drum_omega"])
            agg["max_drum_transition_snap_rad"] = max(agg["max_drum_transition_snap_rad"], st["max_drum_transition_snap"])
        else:
            failures.append(msg)
            if len(failures) <= 15:
                print(f"   [FAIL] {msg}")

    elapsed = time.perf_counter() - t0
    print("-" * 78)
    print(f"FUZZ RESULT: {passed}/{N_SCENARIOS} PASSED ({len(failures)} failed) in {elapsed:.2f} s")
    print(json.dumps(agg, indent=2))
    print("=" * 78)

    if not drum_ok or not cam_ok or not showcase_ok or len(failures) > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
