window.SIMON_METHOD = { "write": { "title": "Motion program · trial 2", "kind": "Recorded on G1", "caption": "An excerpt from the program SIMON actually sent.", "code": `{
  "hand": "right",
  "keep_scene": true,
  "waist_yaw_max_deg": 25,
  "waist_pitch_max_deg": 25,
  "program": [
    {"name": "tuck", "frame": "station",
     "pos": [0.26, -0.08, 1.0],
     "palm_dir": [-0.1736, 0, -0.9848],
     "finger_dir": [0.9848, 0, -0.1736], "grip": "wide",
     "duration_s": 2.0,
     "note": "the builder's ready pose = this wrist xy: keeps the carried hand short of the door and on its inner side"},
    {"name": "walk_in",
     "walk": {"target": "handle",
              "at_pelvis_xy_m": [0.426, -0.154],
              "heading_deg": "keep"}, "hold_s": 1.0},
    {"name": "above", "frame": "R",`, "video": "media/story/door_t002.mp4", "poster": "media/story/door_t002.jpg", "videoLabel": "The revised program, executed on the real robot", "speed": "3×" }, "verify": { "title": "Execution feedback · trial 4 → 5", "kind": "Reference vs. execution", "caption": "A measured failure leads to a testable motion revision.", "video": "media/story/grasp_t005.mp4", "poster": "media/story/grasp_t005.jpg", "videoLabel": "Trial 5 · reaching with the revised hand target", "speed": "2×" }, "remember": { "title": "Experience · lesson E005", "kind": "Language context", "caption": "SIMON carries verified experience into later trials.", "video": "media/story/grip_t011.mp4", "poster": "media/story/grip_t011.jpg", "videoLabel": "Trial 11 · a further revision to retain the grasp", "speed": "2×" } };
