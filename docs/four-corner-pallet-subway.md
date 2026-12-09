# Master 4-Corner Pallet-Subway Engineering Spec & Collision Verification

# Mark 1 — 4-Corner Pallet-Subway Dining & Card Table: Master Reconciled CAD Specification & Verification Proof

All 5 specialist reports have been reconciled into **one clash-free millimeter coordinate system** (`Origin (0, 0, 0)` on the LVP floor below table center, `+Z` UP to `Z_TOP = 749.30 mm` / `29.50"`, `+X` East, `+Y` North) and verified across **42/42 automated geometric, 3D AABB sweep, hydraulic, structural, acoustic, canine-safe, and battery gates** in [verify_master_integration.py](../sims/verify_master_integration.py) (validated JSON artifact: [specs/four_corner_subway.json](../specs/four_corner_subway.json)).

---

## 1. Master Reconciled Spec JSON (`specs/four_corner_subway.json`)

```json
{
  "meta": {
    "schema_version": "1.0.0",
    "project": "Mark 1 — 4-Corner Pallet-Subway Dining & Card Table",
    "target_file": "specs/four_corner_subway.json",
    "units": {"length": "mm", "angle": "deg", "mass": "kg", "force": "N", "time": "s", "power": "W", "energy": "Wh", "currency": "USD"},
    "coordinate_frame": {
      "origin": [0.0, 0.0, 0.0],
      "description": "Origin on LVP floor below table center; +X East (open wall +1930 mm); +Y North (patio slider +1892 mm); +Z UP (Z_TOP = 749.30 mm / 29.50 in)",
      "threejs_world_root_transform": {"rotation_x_rad": -1.5707963267948966, "scale": 0.001, "formula": "three = [x/1000, z/1000, -y/1000]"}
    },
    "verification": {"gates_passed": 42, "gates_failed": 0, "min_3d_sweep_gap_mm": 0.4, "min_moving_mechanism_gap_mm": 2.0}
  },
  "room_and_seating": {
    "room_bounds_mm": {"x_west_island": -2146.0, "x_east_wall": 1930.0, "y_south_living": -2007.0, "y_north_patio": 1892.0, "volume_m3": 217.0, "surface_area_m2": 255.0},
    "aisle_clearances_mm": {"east_open_wall": 1244.2, "north_patio_slider": 1206.2, "west_with_18in_stools": 1003.0, "south_living": 1321.2, "nw_fridge_alcove": 1186.6},
    "cardinal_seats_deg": [0, 90, 180, 270],
    "six_player_seats_deg": [0, 60, 120, 180, 240, 300],
    "diagonal_spokes_deg": [45, 135, 225, 315],
    "chairs": {
      "count": 6,
      "dimensions_mm": {"width": 495.0, "depth": 533.0, "seat_z": 465.0, "back_z": 965.0},
      "primary_cardinal_radius_mm": 860.0,
      "perimeter_overflow_xy_mm": [[-1380.0, 1520.0], [1480.0, 1480.0]]
    },
    "ergonomics_mm": {
      "cardinal_knee_z_under_50mm_rib": 680.85,
      "cardinal_knee_z_outside_rib": 704.85,
      "cardinal_knee_radial_depth": 453.8,
      "diagonal_arm_knee_z": 654.85,
      "corner_cartridge_bottom_z": 638.5,
      "cardinal_thigh_to_cartridge_lateral_clear": 23.95,
      "rim_shoulder_line_to_corner_station": 370.2,
      "seated_80yo_shoulder_to_corner_station": 526.8,
      "unbroken_solid_center_disk_od": 850.0
    }
  },
  "z_stack_mm": {
    "lvp_floor": 0.0,
    "glides_and_spreader_cups": [0.0, 12.5],
    "hardwood_toe_ring": [3.0, 26.0],
    "baseplate_octagon_32in": [12.5, 22.025],
    "base_gussets_exterior": [22.025, 111.0],
    "internal_floor_acoustic_pan": [22.025, 39.0],
    "pedestal_steel_spine": [22.025, 704.85],
    "fluted_oak_cladding": [26.0, 700.0],
    "east_service_door_clear": [45.0, 588.0],
    "lower_utility_bay_clear": [39.0, 285.0],
    "battery_256wh_flat": [39.0, 116.0],
    "m18_backup_sled_zone": [124.0, 214.0],
    "drip_bottle_500ml": [39.0, 164.0],
    "drain_funnel_manifold": [164.0, 186.0],
    "rp2350b_master_pcb_enclosure": [140.0, 240.0],
    "vault_floor_bulkhead_and_drip_shelf": [285.0, 295.0],
    "deep_vault_clear": [295.0, 595.0],
    "core_carrier_tray": [300.0, 303.0],
    "accuride_350mm_overtravel_slides": [303.0, 348.7],
    "core_shuffler_envelope": [315.0, 575.0],
    "drum_54slot_center_z": 415.0,
    "drum_ptfe_shroud_bounds": [318.0, 512.0],
    "pallet_vault_comb_pass_z_bot": 518.0,
    "comb_input_output_stage_z_top": 531.0,
    "ricoh_frr_feed_plane_z": 551.9,
    "inner_acoustic_partition_and_airlock": [595.0, 615.0],
    "upper_turret_plenum_clear": [615.0, 704.85],
    "turret_slewing_bearing": [617.0, 635.0],
    "bridge_stage0_frame": [635.0, 660.0],
    "corner_cartridge_housing": [638.5, 749.3],
    "diagonal_hollow_spider_arms": [654.85, 714.85],
    "arm_internal_steel_bore": [657.85, 711.85],
    "corner_lift_park_z": 665.0,
    "spoke_sled_rail_seat_z": 670.0,
    "pallet_transit_z": [670.0, 673.5],
    "bridge_liftoff_pallet_z": [674.0, 677.5],
    "cardinal_stiffener_ribs_recessed": [680.85, 718.85],
    "bridge_box_scissor_top_rail_z": 700.0,
    "tabletop_slab": [704.85, 749.3],
    "bronze_valley_collar_parked": [714.5, 722.0],
    "bronze_valley_collar_lifted": [741.6, 749.1],
    "corner_cap_dropped_and_tucked": [733.3, 739.3],
    "corner_cap_closed_flush": [743.3, 749.3],
    "pallet_reception_z_top": 744.8,
    "pallet_presentation_z_top": 750.8
  },
  "tabletop_slab": {
    "size_in": [54.0, 54.0],
    "size_mm": [1371.6, 1371.6],
    "superellipse": {"a_mm": 685.8, "n": 2.8, "r_cardinal_mm": 685.8, "r_diagonal_45_mm": 757.18, "surface_area_m2": 1.637},
    "thickness_mm": 44.45,
    "layup_mm": {"top_oak_face": 3.175, "baltic_birch_26ply_core": 38.1, "bottom_oak_face": 3.175},
    "perimeter_solid_band_mm": {"width": 50.8, "top_bullnose_r": 6.0, "vertical_fascia": 14.45, "swiss_chamfer_45deg_drop": 24.0, "glue_shoulder_behind_chamfer": 26.8},
    "underside_dados_mm": {"diagonal_arm_dado_depth": 10.0, "wood_above_diagonal_arm": 34.45, "cardinal_rib_dado_depth": 14.0, "wood_above_cardinal_rib": 30.45, "center_disk_untouched_od": 850.0},
    "mass_kg": 47.8
  },
  "pedestal_and_structure": {
    "glides_8x": {"bolt_circle_od_mm": 775.0, "angles_deg": [0, 45, 90, 135, 180, 225, 270, 315], "spreader_cup_od_mm": 88.9, "felt_thickness_mm": 3.0, "total_contact_area_in2": 76.97, "steel_overhang_margin_mm": 4.05},
    "baseplate": {"shape": "regular_octagon_vertices_on_0_45_deg", "flat_to_flat_mm": 813.0, "circumdia_mm": 880.0, "thickness_mm": 9.525, "center_bore_od_mm": 360.0, "material": "A36 steel + 8x 1/4 in MIG gussets (r=203..350 mm, h=89->12 mm)"},
    "steel_spine": {
      "shape": "regular_octagon_flats_on_0_45_deg",
      "flat_to_flat_outer_mm": 406.0,
      "circumdia_outer_mm": 439.5,
      "flat_face_width_mm": 168.17,
      "wall_thickness_mm": 3.0,
      "internal_steel_ff_mm": 400.0,
      "acoustic_liner_mm": {"mlv": 2.0, "melamine": 15.0, "total": 17.0},
      "clear_lined_bore_ff_mm": 366.0,
      "east_service_door_mm": {"y_range": [-122.0, 122.0], "clear_width": 244.0, "z_range": [45.0, 588.0], "clear_height": 543.0, "c_return_flange": [38.0, 3.0]},
      "mid_bulkhead_z_mm": [285.0, 295.0]
    },
    "fluted_wood_cladding": {"outer_od_mm": 464.0, "flute_count": 36, "east_door_arc_deg": [-36.0, 36.0], "east_door_chord_mm": 270.0, "magnetic_attachment": "recessed N52 magnets direct to A36 spine, seams hidden in flute valleys"},
    "diagonal_hollow_spider_arms_4x": {
      "angles_deg": [45, 135, 225, 315],
      "radial_span_mm": [203.0, 427.0],
      "outer_section_mm": [138.0, 60.0],
      "wall_thickness_mm": 3.0,
      "inner_steel_bore_mm": [132.0, 54.0],
      "felt_liner_mm": 2.5,
      "mounting_flange": "6.35 mm welded plate, 6x M10 Cl 8.8 bolts onto 168.2 mm octagon diagonal flat (+15.1 mm/side margin)",
      "isolated_subrail_mm": {"silicone_40a_strip": 2.5, "al_subrail": 1.65, "fn_hz": 24.0},
      "linear_guide": "2x igus DryLin N17 (6.0 mm H) + vertical-on-edge 6 mm GT2 belt",
      "internal_partitioned_drain_conduit": {
        "t_range_mm": [-63.0, -49.5],
        "baffle_t_mm": [-49.5, -48.0],
        "tube_id_od_mm": [7.94, 11.0],
        "centerline_z_start_end_mm": [705.35, 668.0],
        "slope_deg": 9.47,
        "cola_flow_mLs": {"gravity_only": 25.4, "with_pedestal_drop_leg": 63.6}
      }
    },
    "cardinal_stiffener_ribs_4x": {
      "angles_deg": [0, 90, 180, 270],
      "radial_span_mm": [203.0, 635.0],
      "section_mm": {"width": 50.0, "height_taper": [38.0, 20.0], "wall": 3.0, "slab_dado": 14.0, "exposed_below_slab": [24.0, 6.0]}
    },
    "north_passive_park_pocket": {"angle_deg": 90, "radial_span_mm": [203.0, 295.0], "dock_r_mm": 250.0, "arc_gap_to_45_135_arms_mm": 26.41, "actuators": 0}
  },
  "corner_portals_4x": {
    "r_station_mm": 485.0,
    "stations": [
      {"id": "NE", "angle_deg": 45, "center_xy_mm": [342.95, 342.95], "retracted_cap_xy_mm": [424.26, 424.26], "nerts_deck_color": "Cobalt Blue"},
      {"id": "NW", "angle_deg": 135, "center_xy_mm": [-342.95, 342.95], "retracted_cap_xy_mm": [-424.26, 424.26], "nerts_deck_color": "Forest Emerald"},
      {"id": "SW", "angle_deg": 225, "center_xy_mm": [-342.95, -342.95], "retracted_cap_xy_mm": [-424.26, -424.26], "nerts_deck_color": "Antique Gold"},
      {"id": "SE", "angle_deg": 315, "center_xy_mm": [342.95, -342.95], "retracted_cap_xy_mm": [424.26, -424.26], "nerts_deck_color": "Crimson Red"}
    ],
    "card_orientation": "88.90 mm long-edge tangential (t), 63.50 mm short-edge radial (r) — zero 90-deg twist into Core Shuffler",
    "cartridge_local_envelope_mm": {"r_range": [-58.0, 182.0], "t_range": [-82.0, 82.0], "z_range": [638.5, 749.3], "mass_each_kg": 2.235},
    "bezel_and_cap_mm": {
      "bezel_outer_t_x_r": [144.0, 120.0],
      "bezel_aperture_t_x_r": [124.8, 100.8],
      "hairline_seam": 0.4,
      "cap_t_x_r_x_thick": [124.0, 100.0, 6.0],
      "cap_vertical_drop": 10.0,
      "cap_outward_tuck": 115.0,
      "tucked_cap_clear_past_bezel": 14.6,
      "nose_housing_clear_to_rim_mm": 80.32,
      "nose_housing_clear_to_24mm_chamfer_mm": 56.32,
      "nose_composite_roof_z": [741.8, 749.3],
      "nose_drip_pan_z_slope_2deg": [726.0, 722.09],
      "surge_buffer_ml_per_corner": 81.6
    },
    "rising_bronze_valley_collar_mm": {"outer_t_x_r": [123.8, 99.8], "clear_id_t_x_r": [103.6, 77.6], "height": 7.5, "funnel_slope_deg": 20.6, "valley_floor_z": 743.3, "effective_80yo_finger_undercut_mm": 9.5, "actuation": "passive via 4x spring-buffered outrigger posts on Lift Stage (0 extra motors)"},
    "sequenced_single_motor_drive": {
      "motor": "1x iFlight GM3506 FOC BLDC + AS5600 + 3:1 GT2 clutching belt-cam (saves 4 motors vs dual-motor)",
      "total_carriage_stroke_mm": 185.13,
      "phases_mm": {"closed_0deg_lock_shelf": [0.0, 2.0], "vertical_drop_ramp_29deg": [2.0, 20.0], "outward_tuck_clutch": [20.0, 135.0], "x_scissor_lift_L124mm": [135.0, 180.13], "tdc_0deg_deadstop_lock": [180.13, 185.13]},
      "scissor_angle_deg": [6.5, 51.0],
      "scissor_vertical_stroke_mm": 82.3,
      "peak_motor_torque_mNm": 98.0,
      "torque_safety_factor_cont": 2.55,
      "full_cycle_time_s": 2.64,
      "knuckle_tap_deflection_800g_mm": 0.083,
      "hardware_breakaway_pinch_peak_N": 1.274
    },
    "ritual_sensors_and_light": {
      "light": "0.80 mm recessed indirect 2200 K satin-brass hairline (OFF when idle or deck offered)",
      "load_cell": "TAL221 1.5 kg + HX711 (75-130 g steady 0.9 s accept; 200-800 g knuckle-tap ignored)",
      "height_guard": "VL53L4CD 1-pixel 940 nm scalar ToF (< 30 mm rejects cups/hands; zero imaging)"
    }
  },
  "subway_bridge_and_airlock": {
    "fork_pallet_4x": {
      "footprint_t_range_mm": [-45.5, 49.5],
      "tines_r_ranges_mm": [[-34.0, -26.0], [-14.0, -7.0], [7.0, 14.0], [26.0, 34.0]],
      "spine_t_range_mm": [45.5, 49.5],
      "thickness_mm": 3.5,
      "material": "2.5 mm 304L SS + 1.0 mm charcoal merino wool baize",
      "mass_g": 82.0,
      "comb_r_gap_mm": 2.5,
      "sled_vs_lift_t_gap_mm": 4.0
    },
    "spoke_radial_drives_4x": {"motor": "GM2804 FOC + AS5048A hub-mounted at R=207 mm in welded acoustic steel boots", "r_dock_mm": 250.0, "r_wait_clear_of_gate_mm": 294.0, "r_station_mm": 485.0, "max_accel_g": 0.22},
    "pedestal_swing_gates_4x": {"r_hinge_mm": 203.0, "plate": "2.0 mm 304L + 2.5 mm wool felt", "actuators": 0, "opened_by": "Bridge Stage 1 UHMW nose roller", "parked_z_bot_mm": 704.85},
    "central_rotary_bridge": {
      "outer_sweep_od_mm": 340.0,
      "radial_clear_to_lined_octagon_mm": 13.0,
      "bearing_id_od_mm": [300.0, 340.0],
      "rotation_range_deg": [-135.0, 135.0],
      "slip_rings": 0,
      "stage0_half_length_mm": 158.0,
      "stage1_length_mm": 264.0,
      "stage1_overlap_at_dock_mm": 151.0,
      "stage2_s_range_mm": [-90.0, 250.0],
      "box_scissor_z": {"type": "2-tier twin-plane 304L (t in [+49.5, +58.5 mm])", "link_length_mm": 104.0, "top_rail_z_mm": 700.0, "z_range_mm": [518.0, 674.0], "angle_deg": [7.2, 61.0], "tr6x2_stroke_mm": 52.8}
    },
    "inner_acoustic_partition_and_airlock": {
      "z_range_mm": [595.0, 615.0],
      "stack": "3 mm steel + 3 mm MLV + 11 mm birch/melamine + 3 mm steel (64.5 kg/m2)",
      "drop_aperture_xy_mm": {"x": [-130.0, 95.0], "y": [-52.0, 62.0]},
      "bi_parting_leaves": {"stroke_mm": 60.0, "close_time_s": 0.45, "wedge_ramp_deg": 8.0, "open_clear_to_liner_mm": 9.76}
    }
  },
  "deep_54slot_drum_core": {
    "envelope_mm": {"size": [286.0, 135.0, 260.0], "x": [-127.0, 159.0], "y": [-67.5, 67.5], "z": [315.0, 575.0]},
    "isolation_and_slides": {
      "bobbins": "4x Silicone 30A side-ear shear mounts (fn = 8.0-8.3 Hz, -30 dB real cap)",
      "slides": "2x 350 mm Accuride 3832DO over-travel locking (375.0 mm East stroke)",
      "extracted_x_range_mm": [248.0, 534.0],
      "extracted_clear_past_oak_cladding_mm": 16.0,
      "blind_mate_dock": "8x Mill-Max 0981 (8A) on Shore 30A floating silicone PCB (-1.5 mm zero-arc INTERLOCK, 0.61% bypass)"
    },
    "drum_54slot": {"od_mm": 188.4, "ptfe_shroud_od_mm": 194.0, "center_xyz_mm": [43.0, 0.0, 415.0], "slot_root_mouth_mm": [2.77, 10.33], "fin_material": "0.63 mm 5052 Al", "motor": "GM4108 hollow-hub FOC", "pitch_rpm": 45.0, "nerts_rpm": 110.0},
    "combs_and_frr": {
      "input_comb_x_mm": 55.0,
      "output_comb_x_mm": -90.0,
      "comb_pitch_mm": 145.0,
      "comb_fingers_x_local_mm": [[-23.5, -16.5], [-4.5, 4.5], [16.5, 23.5]],
      "comb_stage_z_top_mm": 531.0,
      "ricoh_pick_brake": "PA03670-0022 (Ø24) + PA03670-0001 (Ø19) @ X=+107.86, Z=551.90 mm",
      "c_chute_radius_mm": 38.0,
      "entry_angle_deg": 38.0,
      "unload_method": "Continuous 360-deg curved stainless plow @ 9:00 (0-deg flat bend-free)",
      "sensors": [
        "2x Murata MA300D1-1 300 kHz Gaussian-enveloped ultrasonic (-283.5 dBc in 8-65 kHz)",
        "VEML3328 1-pixel RGB back-color photodiode + 2 mm opal diffuser (0.0625 lp/mm = 32x below Nyquist; hardware DIP disable)"
      ]
    }
  },
  "actuators_electronics_power": {
    "total_actuators": 15,
    "stepper_motors": 0,
    "solenoids_or_pumps": 0,
    "foc_svpwm_khz": 75.0,
    "driver_ic": "TI DRV8316C (15x total, voltage-mode sinusoidal FOC + SPI OCP)",
    "actuator_breakdown": {
      "corner_portals_sequenced_belt_cam": "4x GM3506 + AS5600 (on 4x RP2350A Corner Satellites)",
      "hub_mounted_spoke_sleds": "4x GM2804 + AS5048A (on RP2350B Master)",
      "central_bridge_theta": "1x GM3506 + AS5048A (on RP2350B Master)",
      "bi_parting_airlock": "1x GM2804 + AS5600 (on RP2350B Master)",
      "central_bridge_s_and_z": "2x GM2804 + AS5048A (on 1x RP2350A Bridge Satellite via 4-wire ±135° ribbon)",
      "deep_vault_core_blade": "1x GM4108 (Drum) + 2x GM2804 (FRR + Output Comb/Plow) on 1x RP2350A Core Satellite"
    },
    "zero_radio_network": {"master": "1x RP2350B (QFN-80, 48/48 GPIOs, 6x DRV8316C = 18 synced PWM ch, hardware TRNG)", "satellites": "6x RP2350A on 1 Mbps RS-485 + 12.8 V bus", "rf_transistors": 0},
    "power_system": {
      "primary_battery": "12.8 V 20 Ah (256 Wh / 230.4 Wh usable @ 90% DoD) UL1642 LiFePO4 laid flat",
      "backup_power": "Keyed XT60 bay + $15 Smart-LVD (15.8 V cutoff) M18/DeWalt sled",
      "charger": "TI BQ25798 5 A (68 W, 3.0 hr 10-90%) or BQ25756 7 A (95 W, 2.2 hr 10-90%) USB-C PD",
      "standby_cutoff": "High-side latching MOSFET w/ magnetic coaster / under-apron reed-wake (50 uA typ / <=150 uA max)",
      "runtime": {"pitch_hand_wh": 0.1571, "pitch_night_40h_wh": 7.78, "nerts_4deck_round_wh": 0.6611, "pitch_nights_per_charge": 29.6, "weekly_mixed_calendar_months_typ_max": [6.4, 6.3]}
    }
  },
  "performance_metrics": {
    "mass_and_floor": {"total_mass_kg": 174.35, "total_mass_lb": 384.4, "cg_z_mm": 464.5, "heaviest_knockdown_module_kg": 47.8, "lvp_contact_pressure_psi": 4.99},
    "stiffness_80lb_mm": {"horiz_nominal_lvp": 0.038, "horiz_spongy_lvp": 0.0539, "vert_diag_45": 0.186, "vert_card_90_cross_spongy": 0.329, "vert_midspan_67p5": 0.335},
    "tipping_lb_conservative_r358": {"vert_worst_31p5deg": 367.2, "sf_at_80lb": 4.59, "sf_at_250lb_sit": 1.47, "horiz_at_ztop": 183.6, "horiz_sf_at_80lb": 2.3},
    "acoustics_vaulted_217m3_1m_dBA": {"room_ambient_floor": [26.0, 30.0], "pitch_45rpm_sealed": 14.3, "pitch_45rpm_one_cap_open": 14.3, "nerts_110rpm_sealed": 20.8, "radial_transit_isolated_pitch": 20.1, "radial_transit_isolated_nerts": 24.1, "corner_open_lift_2p6s": 27.8},
    "canine_safe": {"foc_pwm_khz": 75.0, "ultrasonic_khz": 300.0, "in_band_8_65khz_dBc": -283.5}
  },
  "bom_rollup_usd": {
    "subsystems": [
      {"id": "tabletop_54in", "name": "54\"x54\" Birch/White Oak Slab + 4 Satin-Bronze Bezels/Caps + Fitted 48\" Mat", "qty1": 1845, "qty25": 1020},
      {"id": "pedestal_structure", "name": "32\" Baseplate, 8x Ø3.5\" Glides, 406 mm Oct Spine, 4 Hollow Arms, 4 Cardinal Ribs, Fluted Oak", "qty1": 1045, "qty25": 588},
      {"id": "corners_and_spokes", "name": "4x 1-Motor GM3506 Belt-Cam Corner Cartridges + Rising Collars + Breakaway + 4x Hub Spoke Belts", "qty1": 718, "qty25": 386},
      {"id": "bridge_and_airlock", "name": "Ø300/340 Rotary Bridge (2-Stage S + Box-Scissor Z + 90° Park-Pocket) + Bi-Parting Airlock", "qty1": 342, "qty25": 178},
      {"id": "deep_drum_core", "name": "188.4 mm 54-Slot Drum Core + Ricoh FRR + GM4108/2804 + 300 kHz Murata + VEML3328 + 350 mm Accuride", "qty1": 495, "qty25": 264},
      {"id": "electronics_power", "name": "RP2350B Master + 6 RP2350A Satellites + 15x DRV8316C + 256 Wh LiFePO4 + Floating Pogo + M18 Sled", "qty1": 548, "qty25": 276},
      {"id": "acoustics_spill", "name": "Silicone 30A Bobbins + MLV/Melamine/Felt + 4x 304L Gutters + 5/16\" Drain Manifold + 500 mL Bottle", "qty1": 235, "qty25": 116}
    ],
    "grand_total_commissioned_top": {"qty1": 5228, "qty25": 2828},
    "grand_total_diy_wood_top": {"qty1": 4478, "qty25": 2828},
    "electromechanical_power_acoustics_only": {"qty1": 2338, "qty25": 1220}
  },
  "studio_3d": {
    "pbr_palette": {
      "oak_slab": {"hex": "#3b281e", "metalness": 0.0, "roughness": 0.42, "clearcoat": 0.14},
      "oak_staves": {"hex": "#35231a", "metalness": 0.0, "roughness": 0.45, "clearcoat": 0.1},
      "bronze_bezel": {"hex": "#9c7a4c", "metalness": 0.85, "roughness": 0.32},
      "amber_2200k_glow": {"hex": "#ffb85c", "emissive": "#ff9d33", "idle_intensity": 0.0, "active_intensity": 2.4},
      "steel_spine_arms": {"hex": "#475569", "metalness": 0.62, "roughness": 0.44},
      "ss_304l": {"hex": "#cbd5e1", "metalness": 0.9, "roughness": 0.26},
      "wool_baize": {"hex": "#22252a", "metalness": 0.0, "roughness": 0.95, "sheen": 0.45},
      "drum_fins_al": {"hex": "#d8e0e8", "metalness": 0.88, "roughness": 0.24},
      "copper_stator": {"hex": "#b86532", "metalness": 0.92, "roughness": 0.28},
      "ricoh_pick_blue": {"hex": "#2563eb", "roughness": 0.78},
      "ricoh_brake_amber": {"hex": "#d97706", "roughness": 0.8},
      "murata_300k_emerald": {"hex": "#10b981", "beam": "#34d399"},
      "silicone_30a_bobbins": {"hex": "#e08b2c", "roughness": 0.48},
      "decks": {"SE_red": "#a61c24", "NE_blue": "#1b467a", "NW_emerald": "#1b6241", "SW_gold": "#b07d24"}
    },
    "cameras_eng_mm": [
      {"id": 1, "name": "Hero Dining", "pos": [1560, -2020, 1460], "target": [0, 0, 475], "fov": 36, "slab_opacity": 1.0, "cladding": "closed", "explode": 0.0, "room": true},
      {"id": 2, "name": "Corner Cut Ritual", "pos": [685, -745, 1015], "target": [343, -343, 755], "fov": 34, "slab_opacity": 1.0, "cladding": "closed", "explode": 0.0, "room": true},
      {"id": 3, "name": "Subway X-Ray", "pos": [1180, -1180, 2240], "target": [0, 0, 560], "fov": 38, "slab_opacity": 0.22, "cladding": "cutaway", "explode": 0.0, "room": false},
      {"id": 4, "name": "Deep Vault & Drum", "pos": [1100, -400, 460], "target": [25, 0, 425], "fov": 34, "slab_opacity": 0.35, "cladding": "open", "explode": 0.0, "room": false},
      {"id": 5, "name": "Knee & Room Clear", "pos": [1720, -560, 465], "target": [0, 0, 415], "fov": 36, "slab_opacity": 1.0, "cladding": "closed", "explode": 0.0, "room": true},
      {"id": 6, "name": "Exploded DFM", "pos": [1700, -2840, 1980], "target": [40, 0, 950], "fov": 38, "slab_opacity": 0.85, "cladding": "cutaway", "explode": 1.0, "room": false}
    ],
    "exploded_dfm_layers_mm": [
      {"id": "L0", "name": "8x Ø3.5\" Glides & Felt Cups", "dz": 0, "dr": 0, "dx": 0},
      {"id": "L1", "name": "32\" Baseplate + 8x Gussets + Toe", "dz": 85, "dr": 0, "dx": 0},
      {"id": "L2", "name": "Lower Bay (256Wh + 500mL + PCB)", "dz": 220, "dr": 0, "dx": 0},
      {"id": "L3", "name": "406 mm Octagonal Steel Spine", "dz": 475, "dr": 0, "dx": 0},
      {"id": "L4", "name": "Ø464 Fluted Oak Staves + East Door", "dz": 475, "dr": 260, "dx": 0},
      {"id": "L5", "name": "Core Shuffler Blade + Slides", "dz": 475, "dr": 0, "dx": 460},
      {"id": "L6", "name": "Bridge + Airlock + 4 Hollow Arms", "dz": 730, "dr": 0, "dx": 0},
      {"id": "L7", "name": "54\" Composite Oak/Birch Slab", "dz": 970, "dr": 0, "dx": 0},
      {"id": "L8", "name": "4x Bronze Bezels & Flush Caps", "dz": 1140, "dr": 0, "dx": 0}
    ],
    "animations": {
      "dining_closed": {"duration_s": 8.0, "caps_r_mm": 0.0, "caps_z_top_mm": 749.3, "amber_intensity": 0.0},
      "pitch_2deck_swap": {
        "real_swap_s": 6.15,
        "real_bg_shuffle_s": 48.95,
        "studio_cycle_s": 16.0,
        "keyframes": [
          {"u": 0.0, "t_real_s": 0.0, "phase": "SE Drop & Grace Beat", "se_cap_r": 115.0, "se_cap_z": 739.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 485.0, "active_pal_deg": 315.0, "active_pal_z_top": 744.8, "bridge_deg": 315.0, "bridge_s": 0.0, "bridge_z_pal": 674.0, "airlock_mm": 0.0},
          {"u": 0.14, "t_real_s": 0.65, "phase": "SE Lower & Flush Seal", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 485.0, "active_pal_deg": 315.0, "active_pal_z_top": 673.5, "bridge_deg": 315.0, "bridge_s": 215.0, "bridge_z_pal": 665.0, "airlock_mm": 0.0},
          {"u": 0.28, "t_real_s": 1.33, "phase": "SE Subway Inward", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 250.0, "active_pal_deg": 315.0, "active_pal_z_top": 673.5, "bridge_deg": 315.0, "bridge_s": 250.0, "bridge_z_pal": 665.0, "airlock_mm": 0.0},
          {"u": 0.34, "t_real_s": 1.51, "phase": "Bridge Vertical Lift", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 250.0, "active_pal_deg": 315.0, "active_pal_z_top": 677.5, "bridge_deg": 315.0, "bridge_s": 250.0, "bridge_z_pal": 674.0, "airlock_mm": 0.0},
          {"u": 0.44, "t_real_s": 2.19, "phase": "Retract & Rotate 0°", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 55.0, "active_pal_deg": 0.0, "active_pal_z_top": 677.5, "bridge_deg": 0.0, "bridge_s": 55.0, "bridge_z_pal": 674.0, "airlock_mm": 60.0},
          {"u": 0.52, "t_real_s": 2.74, "phase": "Vault Drop Input Comb", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 55.0, "active_pal_deg": 0.0, "active_pal_z_top": 521.5, "bridge_deg": 0.0, "bridge_s": 55.0, "bridge_z_pal": 518.0, "airlock_mm": 60.0},
          {"u": 0.58, "t_real_s": 3.19, "phase": "145 mm Zero-Slide Pass", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": -90.0, "active_pal_deg": 0.0, "active_pal_z_top": 521.5, "bridge_deg": 0.0, "bridge_s": -90.0, "bridge_z_pal": 518.0, "airlock_mm": 60.0},
          {"u": 0.66, "t_real_s": 3.74, "phase": "Vault Lift Output Comb", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": -90.0, "active_pal_deg": 0.0, "active_pal_z_top": 677.5, "bridge_deg": 0.0, "bridge_s": -90.0, "bridge_z_pal": 674.0, "airlock_mm": 60.0},
          {"u": 0.78, "t_real_s": 4.56, "phase": "Seal Airlock & Turn NE", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 250.0, "active_pal_deg": 45.0, "active_pal_z_top": 677.5, "bridge_deg": 45.0, "bridge_s": 250.0, "bridge_z_pal": 674.0, "airlock_mm": 0.0},
          {"u": 0.88, "t_real_s": 5.42, "phase": "NE Subway Outward", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 0.0, "ne_cap_z": 749.3, "active_pal_r": 485.0, "active_pal_deg": 45.0, "active_pal_z_top": 673.5, "bridge_deg": 45.0, "bridge_s": 0.0, "bridge_z_pal": 674.0, "airlock_mm": 0.0},
          {"u": 1.0, "t_real_s": 6.15, "phase": "NE Offer & TDC Lock", "se_cap_r": 0.0, "se_cap_z": 749.3, "ne_cap_r": 115.0, "ne_cap_z": 739.3, "active_pal_r": 485.0, "active_pal_deg": 45.0, "active_pal_z_top": 750.8, "bridge_deg": 45.0, "bridge_s": 0.0, "bridge_z_pal": 674.0, "airlock_mm": 0.0}
        ]
      },
      "nerts_4deck_queue": {"real_pipelined_s": 122.5, "studio_cycle_s": 24.0, "order": ["NW (135°)", "NE (45°)", "SW (225°)", "SE (315°)"], "park_pocket_deg": 90.0, "idle_drum_gap_s": 0.0},
      "deep_54slot_shuffle": {
        "real_pitch_s": 48.95,
        "real_nerts_s": 26.79,
        "studio_cycle_s": 18.0,
        "phases": [
          {"u": [0.0, 0.12], "action": "Input Comb lifts long-edge deck to Z=551.9 mm; Ricoh pick bail engages"},
          {"u": [0.12, 0.64], "action": "Ricoh FRR -> 300 kHz Murata + VEML3328 -> R=38 mm C-chute -> 188.4 mm 54-slot drum @ 45 RPM"},
          {"u": [0.64, 0.7], "action": "9:00 PTFE shroud opens; curved stainless plow swings 20° into 14 mm drum groove"},
          {"u": [0.7, 1.0], "action": "Single continuous 360° plow unload (0° bend) onto Output Comb -> lifts to Z=531.0 mm"}
        ]
      },
      "service_pull_5sec": {
        "real_pull_s": 5.0,
        "studio_cycle_s": 12.0,
        "keyframes": [
          {"u": 0.0, "east_chair_dx_mm": 0.0, "east_door_dx_mm": 0.0, "core_dx_mm": 0.0, "interlock_on": true, "clamshell_deg": 0.0},
          {"u": 0.14, "east_chair_dx_mm": 450.0, "east_door_dx_mm": 60.0, "core_dx_mm": 0.0, "interlock_on": true, "clamshell_deg": 0.0},
          {"u": 0.24, "east_chair_dx_mm": 450.0, "east_door_dx_mm": 60.0, "core_dx_mm": 5.0, "interlock_on": false, "clamshell_deg": 0.0},
          {"u": 0.48, "east_chair_dx_mm": 450.0, "east_door_dx_mm": 60.0, "core_dx_mm": 375.0, "interlock_on": false, "clamshell_deg": 0.0},
          {"u": 0.66, "east_chair_dx_mm": 450.0, "east_door_dx_mm": 60.0, "core_dx_mm": 375.0, "interlock_on": false, "clamshell_deg": 75.0},
          {"u": 1.0, "east_chair_dx_mm": 0.0, "east_door_dx_mm": 0.0, "core_dx_mm": 0.0, "interlock_on": true, "clamshell_deg": 0.0}
        ]
      }
    }
  }
}
```

---

## 2. Collision & Physics Verification Proof Summary (**42/42 PASS, 0 FAIL**)

Executed via Python (`NumPy`, exact `n = 2.8` superellipse Euclidean rim solver, regular-octagon half-plane margins, 351-step 3D AABB collision sweeps, Churchill/Darcy-Weisbach pipe flow, octave-band `217 m³` Sabine room acoustics):

| Domain | Verified Metric / Gate | Result & Exact Margin | Status |
| --- | --- | --- | :---: |
| **Tabletop & Room** | `54" × 54"` superellipse (`a = 685.8, n = 2.8`) aisles & `R_rim_45` | `R_rim_45 = 757.18 mm`; Aisles: E `1244` (`49.0"`), N `1206` (`47.5"`), W w/ `18"` stools `1003` (`39.5"`), S `1321`, NW fridge `1187 mm` | **PASS** |
| **Center Disk & Reach** | Unbroken center wood Ø (`>= Ø640 mm`) & 80yo reach (`<= 570 mm`) | **`Ø850.0 mm` (`33.46"`, `+210.0 mm` margin)**; rim→station `370.2 mm` (`14.58"`); 80yo shoulder→station `526.8 mm` (`20.74"`, `+43.2 mm` zero-lean margin) | **PASS** |
| **Outward Cap Tuck** | Retracted cap & nose steel vs `R_rim` and `24 mm` `45°` Swiss chamfer | Cap inboard clear `+14.60 mm`; Cap→rim `+101.18 mm`; Nose steel→rim `+80.32 mm`; **Nose steel→Swiss chamfer `+56.32 mm`**; Cut-half + `Ø95` coaster outward `+26.68 mm` | **PASS** |
| **3D AABB Sweeps** | 151-step corner cap/tabs sweep + 200-step Deep Vault drop/glide/pickup | Cap vertical seam `+0.40 mm` exact; outward tuck min gap **`+2.00 mm`**; Vault drop, `145 mm` comb pass & pickup min gap **`+2.50 mm`** (zero shroud/comb/FRR clash) | **PASS** |
| **Seated Knees** | Cardinal (`>= 26.80"`), Diagonal arm (`>= 25.00"`), Thigh lateral clear | Cardinal `680.85 mm` (`26.81"`) under `50 mm` rib / `704.85 mm` (`27.75"`) outside / `453.8 mm` (`17.87"`) depth; Diagonal arm `654.85 mm` (`25.78"`); Cartridge `638.50 mm` (`25.14"`); East thigh→NE cartridge `+23.95 mm` | **PASS** |
| **Octagon & Bridge** | `406 mm` FF octagon (`17 mm` liner → `Ø366 mm` bore) vs `Ø340 mm` Bridge & Airlock | Bridge→liner **`+13.00 mm`**; Airlock aperture inside `Ø300 mm` bearing bore **`+5.97 mm`**; Open beveled airlock leaves→liner **`+9.76 mm`**; Stage 1 overlap `151.0 mm` (`57.2%`); Box-Scissor `7.2°→61.0°`; `90°` Park-Pocket arc gap `+26.41 mm` | **PASS** |
| **Subway Headroom** | Extreme `23.5 mm` U-bow lifted deck (`Z = 701.0 mm`) & Swing-Gate arc | Untouched solid center underside (`704.85`) clear **`+3.85 mm`** (`+6.85 mm` worn `20.5 mm`); Arm parked swing-gate clear **`+3.85 mm`**; Holding sled `R_wait = 294` vs flap arc `R = 254.5`: **`+5.50 mm`** | **PASS** |
| **East Extraction** | `286×135×260 mm` Core + `350 mm` Accuride `3832DO` (`+375 mm` stroke) | Core→liner `+22.84 mm`; Slide ends→steel wall `+8.23 mm`; East door (`244×543 mm`) clears carrier+slides by **`+25.8 mm`/side, `+13.0 mm` top**; Extracted rear (`+248 mm`) clears `Ø464 mm` fluted cladding (`+232 mm`) by **`+16.00 mm`** | **PASS** |
| **Corner Drive & Pinch** | 1-motor `GM3506` belt-cam (`185.1 mm` stroke) + hardware breakaway | Drop pressure angle `29.1°` (`<= 30°`); Peak torque `98.0 mN·m` (**`2.55×` cont. SF**); Cycle `2.64 s`; Breakaway pinch peak **`1.274 N` (`< 1.50 N`)**; `800 g` knuckle-tap flex `0.083 mm` | **PASS** |
| **Spill Hydraulics** | `5/16"` (`7.94 mm` ID) tube in internal partitioned conduit (`9.47°` slope) | Ceiling `+1.00 mm`, floor `+4.65 mm`; Sticky cola flow **`25.4 mL/s` gravity-only** (beats `17.8 mL/s` worst closed-seam surge; `355 mL` in `14.0 s`) / **`63.6 mL/s` w/ pedestal drop-leg** (`5.6 s`) | **PASS** |
| **Structure & Floor** | `174.35 kg` (`384.4 lb`), `8× Ø3.50"` wool-felt cups on `Ø775 mm` BC | LVP load **`4.99 psi` (`<= 5.50 psi`)**; Baseplate steel overhang `+4.05 mm`; `80 lb` flex: **Horiz `0.0380 / 0.0539 mm`** (`<= 0.50`), **Vert `0.335 mm`** (`<= 0.35`); Tipping: **`367.2 lb` vert (`1.47×` @ `250 lb` sit)**, **`183.6 lb` horiz (`2.30×`)** | **PASS** |
| **Acoustics & Canine** | Vaulted `217 m³` LVP room (`1.0 m` ear) & `> 65 kHz` spectral gate | Pitch sealed **`14.3 dBA`** (stays `14.3 dBA` even w/ 1 cap open!), Nerts **`20.8 dBA`**, Isolated radial transit `20.1 / 24.1 dBA`, Corner lift `27.8 dBA`; **`75.000 kHz` FOC (`DRV8316C`)** + **`300 kHz` Gaussian Murata (`-283.5 dBc` in `8–65 kHz`)** | **PASS** |
| **Battery & Cameras** | `256 Wh` LiFePO₄ (`<= 150 µA` reed-wake) & all 6 Three.js presets | **`29.6` Pitch nights** (`1,185` hands); **`6.4 / 6.3 months`** weekly mixed calendar runtime (`50 / 150 µA`); All 6 Three.js cameras clear East wall (`+1930 mm`) by **`>= +210 mm`** | **PASS** |

---

## 3. Key Ingenious Design Resolutions (Reconciling All 5 Specialists)

1. **`54" × 54"` Superellipse + `R_station = 485.0 mm` (Solves Both Reach AND Outward Cap Tuck):**
   Reconciled Specialists 01/02 (`54"`) vs 04/05 (`52"` at `R = 553–560 mm`). Locking **`54" × 54"`** with **`R_station = 485.0 mm`** (the exact perpendicular projection $a/\sqrt{2} = 484.93\text{ mm}$ from adjacent cardinal seats) eliminates 04's Swiss-chamfer clash completely (`+56.32 mm` chamfer margin under outward `+115 mm` tuck!), delivers effortless `20.74"` zero-lean 80yo reach, keeps a **`Ø850.0 mm` (`33.46"`)** untouched solid wood center, fits an outward cut-half + coaster simultaneously, and still leaves `49.0"` East / `47.5"` North / `39.5"` West-with-barstools room aisles.
2. **Vertical Stack Harmonization (`Z_RAIL = 670.0 mm` + `10 mm` Arm Dado + Untouched Center):**
   Reconciled 02's `Z_RAIL = 681.3 mm` (which clashed under an untouched `Z_SLAB_BOT = 704.85 mm` central turret) with 03's `Z_RAIL = 652.0 mm` (which pushed a corner scissor below `25.0"`). Raising the Deep Vault (`Z = 295..595 mm`) above the flat-battery Lower Bay (`Z = 39..285 mm`), placing the Bi-Parting Airlock at `Z = 595..615 mm`, and locking `Z_RAIL = 670.0 mm` (via a shallow `10 mm` dado strictly over the 4 diagonal arms leaving `34.45 mm` wood above while keeping the entire `Ø850 mm` center untouched `44.45 mm`!) lets **all three constraints pass simultaneously**: `+3.85 mm` untouched center clearance over extreme `23.5 mm` U-bowed lifted decks, `25.14"` (`638.5 mm`) corner cartridge bottom, AND a single **2-tier Twin-Plane Box-Scissor (`L = 104 mm`, `7.2°→61.0°`)** bridging `Z = 674.0 ↔ 518.0 mm` cleanly through the `Ø300 mm` hollow-center turret bearing!
3. **`406 mm` FF Octagonal Spine + `350 mm` Over-Travel Slides (Catches Cladding Snag on Extraction):**
   Reconciled 01's `406 mm` FF octagon vs 03's `Ø380 mm` cylinder vs 05's `380 mm` square. The `406 mm` FF octagon lands all 4 diagonal `138 mm` hollow arms and 4 cardinal ribs dead-flat on `168.2 mm` faces for modular knockdown bolting, retains a **`Ø366.0 mm` clear lined bore** (`+13.0 mm` around the `Ø340 mm` Rotary Bridge), and hides both vertical East magnetic door seams inside flute valleys of the `Ø464 mm` wood cladding. Crucially, upgrading 03's `300 mm` slides (`325 mm` stroke, which left the Core rear trapped `-34 mm` inside the `R = 232 mm` oak cladding!) to **`350 mm` Accuride `3832DO` over-travel slides (`375 mm` stroke)** clears the outer wood cladding by **`+16.00 mm`** for effortless lift-off.
4. **100% `Y`-Symmetric Triple Interdigitation + Zero-Slide Spoke-to-Turret Handoff:**
   Eliminated 03's `-6.5 mm` asymmetric offset by centering cards strictly at `t = 0.0 mm` (`Y = 0.0 mm`) on all 4 corner bisectors and shifting the Core Shuffler symmetric (`Y ∈ [-67.5, +67.5 mm]`). The 4-tine Fork-Pallet interleaves in **`r`** (`+2.50 mm` gap) with the Core's 3 stationary Input/Output Combs and in **`t`** (`+4.00 mm` gap) with the Spoke Sled and Corner Lift Stage, while the Bridge's 2-stage telescoping fork grips the pallet's `+t` spine via pure `+4.0 mm` vertical lift-off at `R_dock = 250 mm` — zero horizontal gap-crossing, zero slip rings, and `25.8 mm`/side East door margin.
5. **Single-Motor (`GM3506`) Clutching Belt-Cam Corner + `1.274 N` Hardware Breakaway Pinch Safety:**
   Reconciled 02's dual-motor corner (`8` corner motors) with 04's single-motor sequenced cam (`4` corner motors). A compact `36 mm` carriage on a `3:1` GT2 loop (`185.1 mm` stroke inside `240 mm` cartridge) sequentially unseals (`0°` shelf), drops (`29.1°` ramp), tucks outward `+115 mm` via a cam-unlatched dog, drives the `L = 124 mm` X-scissor + passive rising `20.6°` bronze valley collar, and dead-locks on a `0°` TDC shelf (`2.55×` cont. torque SF, `0.083 mm` knuckle-tap flex, `0 mA` hold), paired with 04's `1.274 N` mechanical breakaway flexure — cutting 4 corner motors (`-\$220` Q1).
6. **Internal Partitioned `9.47°` `5/16"` Drain Conduit (Solves External Chase & Gravity Flow):**
   Eliminated 04's protruding external chase while beating 02's `1/4"` flow bottleneck by partitioning a dedicated `13.5 mm`-wide conduit (`t ∈ [-63.0, -49.5 mm]`) inside the symmetric `138 mm` hollow steel arm. Dropping the `5/16"` (`11.0 mm` OD) silicone tube from `Z = 705.35` to `668.00 mm` over `224 mm` achieves a **`9.47°` slope (`25.4 mL/s` cola gravity-only / `63.6 mL/s` w/ drop-leg)**, cleanly outrunning the `17.8 mL/s` closed-seam surge with zero external protrusions.
7. **Zero-Stepper `15`-Actuator `75.000 kHz` Canine-Safe Network & Reconciled BOM (`\$5,228` Q1 / `\$2,828` Q25):**
   Replaced `TMC2209` steppers (whose internal `23.4–58.5 kHz` PWM violates canine hearing!) with **15× native `12.8 V` sinusoidal FOC BLDCs on `TI DRV8316C` (`75.000 kHz`)**: `6` stationary drives on the `RP2350B` Master (`18` synced PWM pins, 48/48 GPIOs verified), `4` on Corner Satellites, `2` (`S` + `Z`) on a compact `RP2350A` Bridge Satellite (shrinking the `±135°` bridge ribbon to 4 wires!), and `3` on the Core Blade (`100%` zero-radio silicon). Final honest BOM for the upgraded `54"` slab, `32"` baseplate w/ `Ø3.50"` spreader cups, `15` FOC drives, and `350 mm` slides is **`\$5,228` (Qty 1 commissioned top) / `\$4,478` (Qty 1 DIY slab) / `\$2,828` (Qty 25)** (`\$2,338` Q1 / `\$1,220` Q25 electromechanical + power + acoustics only).
