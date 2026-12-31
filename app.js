// Fit Journey - main app
(function () {
  "use strict";
  const KEY = "fitjourney_v1";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- dates ----------
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const fmtDate = (s) => parse(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // ---------- storage ----------
  function defaults() {
    return {
      v: 1,
      settings: { calGoal: 1800, proteinGoal: 160, startDate: today(), alcoholCounts: true, keepScreenOn: true, lastBackup: null, level: "novice" },
      days: {}, weights: [], customFoods: [], customDrinks: [],
    };
  }
  let DB;
  function load() {
    try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = null; }
    if (!DB || !DB.settings) DB = defaults();
    const d = defaults();
    DB.settings = Object.assign(d.settings, DB.settings);
    ["weights", "customFoods", "customDrinks"].forEach((k) => { if (!Array.isArray(DB[k])) DB[k] = []; });
    if (!DB.days) DB.days = {};
    if (!Array.isArray(DB.favEx)) DB.favEx = [];
    if (!Array.isArray(DB.awards)) DB.awards = [];
    Object.values(DB.days).forEach((x) => { if (x.workout && x.workout.done && !x.workout.level) x.workout.level = "novice"; });
    // v2 goal model: sedentary base goal + 100% of logged exercise (applies to all days)
    if (!DB.settings.goalV2) {
      if (DB.settings.calGoal === 2100) DB.settings.calGoal = 1800;
      if (DB.settings.exercisePct == null) DB.settings.exercisePct = 100;
      DB.settings.goalV2 = true;
    }
  }
  function save() {
    PLAN_CACHE = {};
    try { localStorage.setItem(KEY, JSON.stringify(DB)); pushWidget(); }
    catch (e) { alert("Could not save data: " + e.message); }
  }
  const day = (date) => (DB.days[date] = DB.days[date] || {});
  const peekDay = (date) => DB.days[date] || {};

  // ---------- UI state ----------
  const S = { wRange: (function () { try { return localStorage.getItem("fj_wrange") || "ALL"; } catch (e) { return "ALL"; } })(), tab: "today", date: today(), calMode: "exercise", calYear: new Date().getFullYear(), sRange: (function () { try { return localStorage.getItem("fj_srange") || "start"; } catch (e) { return "start"; } })(), trMode: "exercise", recipeFilter: "All", recipeQ: "", rf: { pro: "All", meth: "All", meal: "All", diet: "Any" }, planShuffle: 0, pantryQ: "", rShow: 40 };

  // ---------- totals ----------
  function foodCal(d) { return (d.food || []).reduce((a, f) => a + f.cal, 0); }
  function drinkCal(d) { return (d.drinks || []).reduce((a, f) => a + f.cal, 0); }
  function drinkCount(d) { return (d.drinks || []).reduce((a, f) => a + f.qty, 0); }
  function totalCal(d) { return foodCal(d) + (DB.settings.alcoholCounts ? drinkCal(d) : 0); }
  // ---------- calories burned (net of resting burn) ----------
  function weightLbOn(date) {
    const ws = DB.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    let lb = ws.length ? ws[0].lb : 215;
    ws.forEach((w) => { if (w.date <= date) lb = w.lb; });
    return lb;
  }
  // ACSM metabolic equations; resting 3.5 ml/kg/min excluded so only exercise calories count
  function walkBurn(min, mph, incline, lb) {
    const kg = lb * 0.4536, v = mph * 26.8224, g = (incline || 0) / 100;
    const vo2 = mph > 4 ? 0.2 * v + 0.9 * v * g : 0.1 * v + 1.8 * v * g;
    return Math.max(0, Math.round((vo2 * kg / 1000) * 5 * min));
  }
  const metBurn = (met, min, lb) => Math.round(((met - 1) * 3.5 * lb * 0.4536 / 200) * min);
  const isActive = (d) => !!((d.workout && d.workout.done) || (d.walks && d.walks.length));
  function burned(d, date) {
    let b = (d.walks || []).reduce((a, w) => a + w.cal, 0);
    if (d.workout && d.workout.done) b += d.workout.cal != null ? d.workout.cal : buildPlan(date).burn;
    return b;
  }
  const exPct = () => (DB.settings.exercisePct == null ? 100 : DB.settings.exercisePct);
  const credit = (d, date) => Math.round((burned(d, date) * exPct()) / 100);
  const netCal = (d, date) => totalCal(d) - credit(d, date);
  const FI_NAME = "Fuck it day";
  const waterGoal = () => DB.settings.waterGoal || 64;
  const stepGoal = () => DB.settings.stepGoal || 6000;
  const stepsOf = (d) => +d.steps || 0;
  const MS = window.MaderSteps || null; // present when Fit Journey runs inside the Mader Steps Android app
  const STEPS_APK = "https://github.com/madwad5446/steps/releases/latest";
  const fmtN = (n) => Math.round(n).toLocaleString();
  function heightIn() { const p = DB.settings.profile; return p ? Math.round((p.ft || 0) * 12 + (p.inch || 0)) : 73; }
  function stepMiles(n) { const h = heightIn() || 69; return (n * h * 0.415) / 63360; }
  // Pull step counts from Mader Steps into Fit Journey days.
  function syncSteps() {
    if (!MS) return false;
    let changed = false;
    try {
      if (!DB.settings.stepGoal) { DB.settings.stepGoal = MS.getStepGoal() || 6000; changed = true; }
      const from = DB.settings.stepsSynced && DB.settings.stepsSynced > addDays(today(), -60) ? addDays(DB.settings.stepsSynced, -1) : addDays(today(), -400);
      const got = JSON.parse(MS.getStepsRange(from < DB.settings.startDate ? DB.settings.startDate : from, today()) || "{}");
      Object.keys(got).forEach((dt) => { if (stepsOf(peekDay(dt)) !== got[dt]) { day(dt).steps = got[dt]; changed = true; } });
      DB.settings.stepsSynced = today();
    } catch (e) {}
    return changed;
  }
  // Apply taps made on the home screen widget (water, supplements).
  function takeWidgetTaps() {
    if (!MS) return false;
    let list = [];
    try { list = JSON.parse(MS.takePending() || "[]"); } catch (e) {}
    list.forEach((a) => {
      const dd = day(a.d || today());
      if (a.t === "water") dd.water = Math.max(0, (+dd.water || 0) + (+a.v || 0));
      if (a.t === "supp") dd.supp = !!a.v;
    });
    return list.length > 0;
  }
  let pushTimer = null;
  function pushWidget() {
    if (!MS) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      try {
        const t = today(), d = peekDay(t), plan = buildPlan(t), w = d.workout || {}, ch = w.checks || {};
        let tot = 0, done = 0; plan.blocks.forEach((b) => b.items.forEach((i) => { tot++; if (ch[i.key]) done++; }));
        const goal = DB.settings.calGoal, cr = credit(d, t), eaten = totalCal(d);
        MS.pushSummary(JSON.stringify({
          date: t, eaten, calGoal: goal, budget: goal + cr, left: goal + cr - eaten,
          protein: Math.round(protein(d)), proteinGoal: DB.settings.proteinGoal,
          water: waterOz(d), waterGoal: waterGoal(), supp: !!d.supp,
          exTitle: d.fuckit ? "🍕 " + FI_NAME : plan.type === "rest" ? (d.rest ? "Rest day ✓" : "Rest day") : plan.title.replace(/:.*/, ""),
          exDone: isActive(d), exCal: burned(d, t), exPct: tot ? Math.round((done / tot) * 100) : 0,
          fuckit: !!d.fuckit, rest: !!d.rest, planRest: plan.type === "rest", plan: plan.type === "rest" ? "" : plan.title,
          weighed: DB.weights.some((x) => x.date === t),
        }));
        const lw = DB.weights.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        MS.setProfile(heightIn(), lw ? Math.round(lw.lb) : 0);
        MS.setStepGoal(stepGoal());
        if (DB.settings.widget) MS.setWidgetConfig(JSON.stringify(DB.settings.widget));
        if (MS.setNotifications) MS.setNotifications(JSON.stringify(notifCfg()));
        else if (MS.setReminders) MS.setReminders(JSON.stringify(remindCfg()));
      } catch (e) {}
    }, 250);
  }
  window.fjResume = function () { const a = syncSteps(), b = takeWidgetTaps(); if (a || b) { save(); render(); } else pushWidget(); };
  window.fjBack = function () {
    if ($("#modal").classList.contains("show")) { closeModal(); return true; }
    if (S.tab !== "today") { S.tab = "today"; render(); window.scrollTo(0, 0); return true; }
    return false;
  };
  const waterOz = (d) => +d.water || 0;
  function protein(d) { return (d.food || []).reduce((a, f) => a + (f.p || 0), 0); }

  // ---------- workout planning ----------
  const CAT = { strengthA: "strength", strengthB: "strength", walk: "cardio", yoga: "yoga", mobility: "mobility" };
  const TYPE_LABEL = { strengthA: "Strength A: Lower body + Pull", strengthB: "Strength B: Full body", walk: "Incline Walk + Heel Care", yoga: "Yoga", mobility: "Flexibility and Mobility", rest: "Rest Day" };
  const TYPE_SHORT = { strengthA: "Strength A", strengthB: "Strength B", walk: "Walk", yoga: "Yoga", mobility: "Flexibility", rest: "Rest" };

  function weekStart(date) { const d = parse(date); const dow = (d.getDay() + 6) % 7; return addDays(date, -dow); }

  function suggestType(date) {
    const ws = weekStart(date);
    const done = { strength: 0, cardio: 0, yoga: 0, mobility: 0 };
    let restTaken = false;
    for (let x = ws; x < date; x = addDays(x, 1)) {
      const d = peekDay(x);
      if (d.rest || d.fuckit) restTaken = true;
      if (d.workout && d.workout.done) done[CAT[d.workout.type]]++;
    }
    const need = { strength: Math.max(0, 3 - done.strength), yoga: Math.max(0, 2 - done.yoga), mobility: Math.max(0, 1 - done.mobility) };
    const nonRest = need.strength + need.yoga + need.mobility;
    const daysLeft = 7 - daysBetween(ws, date);
    let consec = 0, y = addDays(date, -1);
    while (isActive(peekDay(y)) && consec < 7) { consec++; y = addDays(y, -1); }
    const yd = peekDay(addDays(date, -1));
    const yCat = yd.workout && yd.workout.done ? CAT[yd.workout.type] : null;

    if (nonRest === 0) return restTaken ? "mobility" : "rest";
    if (!restTaken && daysLeft > nonRest && consec >= 3) return "rest";
    let cands = Object.keys(need).filter((k) => need[k] > 0);
    if (cands.length > 1 && yCat) cands = cands.filter((k) => k !== yCat);
    const order = { strength: 3, yoga: 2, mobility: 1 };
    cands.sort((a, b) => need[b] - need[a] || order[b] - order[a]);
    const pick = cands[0];
    if (pick === "strength") return done.strength % 2 === 0 ? "strengthA" : "strengthB";
    return pick;
  }

  function effectiveType(date) {
    const d = peekDay(date);
    if (d.rest) return "rest";
    if (d.workout && d.workout.type && (d.workout.type !== "walk" || d.workout.done)) return d.workout.type;
    if (d.viewRest) return "rest";
    return suggestType(date);
  }

  function rng(seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const TIMED = ["plank", "sideplank", "wallsit", "b_kneeplank", "a_hollow", "a_longlever", "a_bear", "a_copen", "a_suitcase"];
  const LV_CFG = { B: { sets: 2, rest: "45-60", warm: 2, yoga: 6, flex: 6, min: 20 }, N: { sets: 3, rest: "30-45", warm: 3, yoga: 7, flex: 8, min: 30 }, A: { sets: 4, rest: "30", warm: 3, yoga: 9, flex: 10, min: 40 } };
  const LV_NAME = { B: "Beginner", N: "Novice", A: "Advanced" };
  function favList() { return Array.isArray(DB.favEx) ? DB.favEx : (DB.favEx = []); }
  let PLAN_CACHE = {};
  function planIds(p) { const o = []; p.blocks.forEach((b) => b.items.forEach((i) => o.push(i.id))); return o; }
  // Favorites appear at least once a week (weeks start Monday): earlier days' plans are built first
  // so today's plan knows which favorites are still owed.
  function buildPlan(date) {
    const ck = date + "|" + JSON.stringify(peekDay(date).workout || {}) + "|" + !!peekDay(date).rest + "|" + DB.settings.level + "|" + favList().join(",");
    if (PLAN_CACHE[ck]) return PLAN_CACHE[ck];
    const owed = new Set(favList());
    const ws = weekStart(date);
    for (let x = ws; x < date && owed.size; x = addDays(x, 1)) {
      const k2 = x + "|wk|" + JSON.stringify(peekDay(x).workout || {}) + "|" + !!peekDay(x).rest + "|" + DB.settings.level + "|" + favList().join(",") + "|" + [...owed].join(",");
      const p = PLAN_CACHE[k2] || (PLAN_CACHE[k2] = buildPlanCore(x, new Set(owed)));
      planIds(p).forEach((id) => owed.delete(id));
    }
    return (PLAN_CACHE[ck] = buildPlanCore(date, owed));
  }
  function buildPlanCore(date, owed) {
    const d = peekDay(date);
    const w = d.workout || {};
    const type = effectiveType(date);
    const heelSore = !!w.heelSore;
    const lv = LEVELS[w.level || DB.settings.level || "novice"] || "N";
    const cfg = LV_CFG[lv];
    const week = Math.max(0, Math.floor(daysBetween(DB.settings.startDate, date) / 7));
    const R = rng(date + "|" + type + "|" + (w.shuffle || 0) + "|" + heelSore + "|" + lv);
    const used = new Set();
    const ok = (id) => EX[id] && !(heelSore && EX[id].heel >= 1);
    const take = (opts) => {
      const fav = opts.filter((id) => owed.has(id));
      const src = fav.length ? fav : opts;
      const id = src[Math.floor(R() * src.length)];
      used.add(id); owed.delete(id); return id;
    };
    const pick = (pool) => {
      let opts = pool.filter((id) => !used.has(id) && ok(id) && EX[id].heel < 2);
      if (!opts.length) opts = pool.filter((id) => !used.has(id) && ok(id));
      if (!opts.length) opts = pool.filter((id) => !used.has(id));
      if (!opts.length) opts = pool;
      return take(opts);
    };
    const pickLunge = (pool) => { const opts = pool.filter((id) => !used.has(id)); return take(opts.length ? opts : pool); };
    const P = (slot) => POOLS[slot][lv];
    const sets = cfg.sets;
    const it = (id, rx, secs) => ({ id, rx, secs: secs === undefined ? parseSecs(rx) : secs });
    const blocks = [];
    let title = TYPE_LABEL[type], note = "";
    const coolPool = ["doorway", "crossbody", "figure4", "childs", "hamstretch"];
    const heelPool = ["anklealpha", "footroll", "soleus", "calfstretch"];
    const hold = () => (lv === "B" ? Math.min(20 + week * 5, 40) : lv === "N" ? Math.min(30 + week * 5, 60) : Math.min(40 + week * 5, 75));
    const timeRx = (id, reps, n) => (TIMED.includes(id) ? (n || sets) + " x " + hold() + " sec" + (["a_copen", "sideplank", "a_suitcase"].includes(id) ? " each side" : "") : (n || sets) + " x " + reps);
    const reps = lv === "B" ? "10" : lv === "N" ? "10-12" : "8-10";
    const eachReps = lv === "B" ? "8 each" : lv === "N" ? "10-12 each" : "8-10 each";

    if (type === "strengthA" || type === "strengthB") {
      const wu = []; for (let i = 0; i < cfg.warm; i++) wu.push(it(pick(P("warm")), "60 sec"));
      blocks.push({ name: "Warm-up (" + (cfg.warm + 1) + " min)", items: wu });
      const main = [];
      const one = (id) => /row|kickrdl|slrdl|concentration|sumo|cossack|bulgarian|splitsquat|stepup|reverselunge|slbridge|slhipthrust|floorpress|benchpress|tempofloor|extrot/.test(id) && !/pronerow|sealrow/.test(id);
      const add = (id, r) => main.push(it(id, timeRx(id, r || (one(id) ? eachReps : reps))));
      if (type === "strengthA") {
        add(heelSore ? pick(P("squatHeel")) : pick(P("squat")));
        add(pick(P("hinge")));
        add(pick(P("pull")));
        add(pick(P("upper")), lv === "B" ? "12" : "12-15");
        add(pick(P("hip")), lv === "B" ? "10 each" : "12-15 each");
        add(pick(P("core")), "10 each side");
        if (lv !== "B") add(pick(P("arms")), "12");
      } else {
        let lg;
        if (heelSore) lg = pick(P("squatHeel"));
        else if (lv !== "B" && R() < 0.6) lg = pickLunge(P("lunge"));
        else lg = pick(P("squat"));
        add(lg);
        const ps = pick(P("push")); const cap = EX[ps].cap;
        main.push(it(ps, Math.min(sets, 2) + " x " + (cap ? (cap - 2) + "-" + cap + " (cap: " + cap + ")" : "10 each arm")));
        add(pick(P("pull")));
        add(pick(P("upper")), "12-15");
        add(pick(P("arms")), "12");
        add(pick(P("core")), "10 each side");
        if (lv !== "B") add(pick(P("core")), "10-12");
        note = "Push work is capped at 2 sets to protect your shoulders. Pulling volume is higher on purpose.";
      }
      blocks.push({ name: "Main (" + sets + " rounds, rest " + cfg.rest + " sec between sets)", items: main });
      if (lv === "A") {
        const fin = [pick(P("core")), pick(P("squatHeel")), pick(P("hip"))];
        blocks.push({ name: "Finisher: 2 rounds, 40 sec on / 20 sec off", items: fin.map((id) => it(id, "2 x 40 sec (20 sec rest)", 40)) });
      }
      blocks.push({ name: "Cool-down (4 min)", items: [it(pick(heelPool), "1-2 min"), it(pick(coolPool), "30 sec each side")] });
    } else if (type === "walk" && !heelSore) {
      const incline = Math.min(5 + week, 9);
      const mainMin = Math.min(15 + week * 2, 20);
      const styles = [
        { n: "Steady climb", d: mainMin + " min at " + incline + "% incline, 3.0-3.4 mph" },
        { n: "Rolling hills", d: "Repeat: 2 min at " + incline + "%, 1 min at " + Math.max(1, incline - 3) + "% for " + mainMin + " min, 3.0-3.4 mph" },
        { n: "Pyramid", d: "Raise incline 1% every 2 min up to " + incline + "%, then back down, " + mainMin + " min total" },
      ];
      const st = styles[Math.floor(R() * styles.length)];
      title = "Incline Walk: " + st.n;
      blocks.push({ name: "Treadmill (" + (mainMin + 8) + " min)", items: [it("tmwarm", "5 min, 0-1%, 2.5-3.0 mph"), it("tmmain", st.d, mainMin * 60), it("tmcool", "3 min, flat, easy")] });
      blocks.push({ name: "Heel and calf care (5 min)", items: [it(pick(heelPool), "1-2 min"), it(pick(heelPool), "1-2 min"), it(pick(heelPool), "30 sec each")] });
      note = "No running. If your heel is sore today, flip the heel-sore switch and you get a seated and floor cardio session instead.";
    } else if (type === "walk" && heelSore) {
      title = "Low-Impact Cardio Circuit (heel friendly)";
      const moves = ["kneetuck", "bicycle", "seatedcurlpress", "supinelegs", "seatedtwist", "bridgemarch", "deadbug", "sideleg"];
      const circ = [];
      for (let i = 0; i < 5; i++) circ.push(it(pick(moves), "3 x 40 sec (20 sec rest)"));
      blocks.push({ name: "Warm-up", items: [it("catcow", "60 sec"), it("bridgewarm", "60 sec")] });
      blocks.push({ name: "Circuit: 3 rounds, 1 min rest between rounds (17 min)", items: circ });
      blocks.push({ name: "Heel care", items: [it("footroll", "2 min"), it("anklealpha", "1 round each foot")] });
      note = "Everything here is seated or lying down so your heel gets a break.";
    } else if (type === "yoga") {
      const theme = YOGA_THEMES[Math.floor(R() * YOGA_THEMES.length)];
      title = "Yoga: " + theme.name;
      const pool = theme.poses.concat(P("yogaExtra")).filter((p) => ok(p));
      const chosen = [];
      pool.filter((p) => owed.has(p)).slice(0, 3).forEach((p) => { chosen.push(p); owed.delete(p); });
      [...owed].filter((p) => /^y_/.test(p) && ok(p) && !["y_childs", "y_catcow", "y_twist", "y_savasana"].includes(p)).slice(0, 2).forEach((p) => { chosen.push(p); owed.delete(p); });
      const rest = pool.filter((p) => !chosen.includes(p));
      while (chosen.length < cfg.yoga && rest.length) chosen.push(rest.splice(Math.floor(R() * rest.length), 1)[0]);
      ["y_childs", "y_catcow", "y_twist", "y_savasana"].forEach((p) => owed.delete(p));
      const hold = lv === "B" ? "30-45 sec (4-6 breaths)" : lv === "N" ? "45 sec (5-8 breaths)" : "60 sec (8-10 breaths)";
      blocks.push({ name: "Open (3 min)", items: [it("y_childs", "1 min"), it("y_catcow", "60 sec (8 slow breaths)")] });
      blocks.push({ name: "Practice (about " + (cfg.min - 8) + " min)", items: chosen.map((p) => it(p, hold + ", each side if one-sided")) });
      blocks.push({ name: "Close (4 min)", items: [it("y_twist", "1 min each side"), it("y_savasana", "2-3 min")] });
      note = "No chaturanga or full push-up transitions. Bend your knees in any fold, and never force heels to the floor.";
    } else if (type === "mobility") {
      title = "Flexibility and Mobility";
      const chosen = [];
      for (let i = 0; i < cfg.flex; i++) chosen.push(pick(P("flex")));
      blocks.push({ name: "Warm-up (3 min)", items: [it("catcow", "60 sec"), it(pick(["hipcircle", "squatreach", "halo"]), "60 sec")] });
      blocks.push({ name: "Stretch and mobility (about " + Math.round(cfg.flex * 1.5) + " min)", items: chosen.map((p) => it(p, (lv === "A" ? "90 sec" : "60 sec") + ", each side if one-sided")) });
      blocks.push({ name: "Heel and calf care (4 min)", items: [it(pick(heelPool), "1-2 min"), it(pick(heelPool), "1-2 min")] });
      note = "Ease into each stretch to mild tension, never pain. Breathe slowly and relax deeper on each exhale.";
    } else if (type === "rest") {
      title = "Rest Day";
      blocks.push({ name: "Optional gentle mobility (5-10 min)", items: [it("catcow", "1 min"), it("anklealpha", "1 round each foot"), it("figure4", "30 sec each"), it("y_legswall", "3-5 min")] });
      note = "Recovery is when you get stronger. A relaxed walk outside is fine too.";
    }
    // Late in the week, any favorite still owed gets a bonus block so it shows up at least once.
    const dow = (parse(date).getDay() + 6) % 7; // Mon 0 .. Sun 6
    if (type !== "rest" && type !== "walk" && dow >= 4 && owed.size) {
      const bonus = [...owed].filter((id) => EX[id] && ok(id) && !used.has(id)).slice(0, 3);
      if (bonus.length) blocks.splice(blocks.length - 1, 0, { name: "⭐ Favorites bonus", items: bonus.map((id) => it(id, TIMED.includes(id) ? "2 x " + hold() + " sec" : /^y_/.test(id) ? "45 sec, each side" : "2 x " + reps)) });
      bonus.forEach((id) => owed.delete(id));
    }
    const lbs = weightLbOn(date);
    const mins = cfg.min;
    let burn = 0;
    if (type === "strengthA" || type === "strengthB") burn = metBurn(lv === "A" ? 5 : 4.5, mins, lbs);
    else if (type === "yoga") burn = metBurn(lv === "A" ? 3 : 2.5, mins, lbs);
    else if (type === "mobility") burn = metBurn(2.3, mins - 5, lbs);
    else if (type === "walk" && heelSore) burn = metBurn(4, 25, lbs);
    else if (type === "walk") { const inc = Math.min(5 + week, 9), mm = Math.min(15 + week * 2, 20); burn = walkBurn(5, 2.8, 0.5, lbs) + walkBurn(mm, 3.0, inc * 0.75, lbs) + walkBurn(3, 2.5, 0, lbs) + metBurn(2, 5, lbs); }
    // keys, user edits, added exercises and per-exercise calories
    let kIdx = 0;
    const edits = w.edits || {};
    blocks.forEach((b) => b.items.forEach((itm) => {
      itm.key = itm.id + "_" + kIdx++;
      const e = edits[itm.key];
      if (e) { itm.rx = rxText(e); itm.secs = e.secs || 0; itm.edited = true; }
    }));
    if (w.extra && w.extra.length) {
      blocks.push({ name: "➕ Added by you", extra: true, items: w.extra.filter((e) => EX[e.id]).map((e) => ({ id: e.id, key: "x_" + e.uid, uid: e.uid, rx: rxText(e), secs: e.secs || 0, added: true })) });
    }
    let total = 0, totMin = 0;
    blocks.forEach((b) => b.items.forEach((itm) => { const c = exCalc(itm.id, parseRx(itm.rx), lbs); itm.cal = c.cal; itm.min = c.min; total += c.cal; totMin += c.min; }));
    if (type !== "walk") burn = total;
    return { type, title, blocks, note, heelSore, burn, lv, totMin: Math.round(totMin) };
  }

  // ---------- rendering helpers ----------
  function header(title, showDate) {
    let h = '<div class="hdr"><div class="hdr-row"><h1>' + esc(title) + '</h1><button class="icon" data-a="tab" data-v="more" aria-label="Settings">⚙</button></div>';
    if (showDate) {
      const isToday = S.date === today();
      h += '<div class="datenav"><button data-a="day" data-v="-1">‹</button><span>' + (isToday ? "Today, " : "") + esc(fmtDate(S.date)) + '</span><button data-a="day" data-v="1">›</button>' +
        (isToday ? "" : '<button class="pill" data-a="gotoday">Today</button>') + "</div>";
    }
    return h + "</div>";
  }
  function bar(val, goal, cls) {
    const pct = Math.min(100, goal ? (val / goal) * 100 : 0);
    return '<div class="bar"><div class="fill ' + (cls || "") + '" style="width:' + pct + '%"></div></div>';
  }
  // ---------- adjustable tracker colors ----------
  const COLOR_DEF = {
    exercise: { by: "done", g: 30, y: 15 },
    calories: { g: 0, y: 200 },
    drinks: { g: 0, y: 3 },
    water: { g: 100, y: 50 },
    steps: { g: 100, y: 50 },
  };
  const EX_DEF = { min: { g: 30, y: 15 }, cal: { g: 200, y: 100 } };
  function colorCfg(mode) { return Object.assign({}, COLOR_DEF[mode], ((DB.settings.colors || {})[mode]) || {}); }
  function calClass(total) {
    const g = DB.settings.calGoal, c = colorCfg("calories");
    if (total <= g + c.g) return "green";
    if (total <= g + c.y) return "yellow";
    return "red";
  }
  // Exercise minutes for a day: walks plus the workout exercises you checked (or the whole plan once completed).
  function exMinutes(ds) {
    const d = peekDay(ds), w = d.workout || {};
    let m = (d.walks || []).reduce((a, x) => a + (+x.min || 0), 0);
    const ch = w.checks || {};
    const any = Object.keys(ch).some((k) => ch[k]);
    if (w.done || any) {
      const plan = buildPlan(ds), items = [];
      plan.blocks.forEach((b) => b.items.forEach((i) => items.push(i)));
      const ticked = items.filter((i) => ch[i.key]);
      // Older completed workouts were checked off against an earlier plan layout, so if few checks line up, count the full plan.
      const use = w.done ? (ticked.length >= items.length / 2 ? ticked : items) : ticked;
      let wm = 0; use.forEach((i) => (wm += i.min || 0));
      // Active time leaves out moving between exercises, so a finished session counts at least its planned length.
      if (w.done && plan.type !== "rest") wm = Math.max(wm, ((LV_CFG[plan.lv] || LV_CFG.N).min * use.length) / Math.max(1, items.length));
      m += wm;
    }
    return Math.round(m);
  }

  // ---------- calorie summary card ----------
  function calCard(d, date, tap) {
    const g = DB.settings.calGoal, food = totalCal(d), cr = credit(d, date), net = food - cr, left = g - net;
    const logged = (d.food && d.food.length) || (d.drinks && d.drinks.length);
    return '<div class="card hero cal-hero' + (tap ? " tap" : "") + '"' + (tap ? ' data-a="tab" data-v="food"' : "") + '><div class="label">Calories' + (cr ? " (net of exercise)" : "") + '</div>' +
      '<div class="row"><div class="big">' + net + ' <small>/ ' + g + '</small></div><div class="pill ' + (left >= 0 ? "ok" : "bad") + '">' + (left >= 0 ? left + " left" : -left + " over") + "</div></div>" +
      bar(net, g, logged ? calClass(net) : "") +
      '<div class="eq"><span><b>' + food + '</b> eaten' + (DB.settings.alcoholCounts && drinkCal(d) ? " (incl. " + drinkCal(d) + " alcohol)" : "") + '</span><span>− <b>' + cr + '</b> exercise</span></div>' +
      '<div class="row sub"><span>Protein ' + protein(d) + " / " + DB.settings.proteinGoal + " g</span><span>Drinks " + drinkCount(d) + "</span></div></div>";
  }

  // ---------- views ----------
  function viewToday() {
    const d = peekDay(S.date);
    const plan = buildPlan(S.date);
    const tc = totalCal(d), g = DB.settings.calGoal;
    const dc = drinkCount(d);
    let h = header("Fit Journey", true);
    h += backupBanner();
    // workout card
    const wm = (d.walks || []).reduce((a, w) => a + w.min, 0);
    const status = d.workout && d.workout.done ? '<span class="tag green">Completed</span>' : wm ? '<span class="tag green">Walked ' + wm + " min</span>" : d.rest ? '<span class="tag blue">Rest day</span>' : '<span class="tag gray">Not done yet</span>';
    const b = burned(d, S.date);
    h += '<div class="card hero wk-hero tap" data-a="tab" data-v="workout"><div class="row"><div><div class="label">Workout</div><div class="big">' + esc(plan.title) + "</div>" + (b ? '<div class="sub">🔥 ' + b + " cal burned</div>" : "") + "</div>" + status + "</div></div>";
    h += fuckitCard(d);
    h += calCard(d, S.date, true);
    h += stepsCard(d);
    // weight quick card
    const lastW = DB.weights.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    h += '<div class="card"><div class="label">Weight</div><div class="row"><div class="big">' + (lastW ? lastW.lb + " <small>lb on " + esc(fmtDate(lastW.date)) + "</small>" : "<small>No weigh-ins yet</small>") +
      '</div></div><div class="row gap"><input id="wIn" type="number" inputmode="decimal" step="0.1" placeholder="Weight (lb)"><button class="btn" data-a="addWeight">Log for this date</button></div>' + weightChart() + "</div>";
    // streaks
    const sr = S.sRange, sOpts = [["start", "Since you started (" + fmtDate(DB.settings.startDate).replace(/^\w+, /, "") + ")"], ["7", "Past week"], ["30", "Past month"], ["90", "Past 3 months"], ["180", "Past 6 months"], ["365", "Past 365 days"], ["MTD", "Month to date"], ["YTD", "Year to date"]];
    h += '<div class="card statcard"><select id="sRangeSel" class="psel stsel">' + sOpts.map(([k, l]) => '<option value="' + k + '"' + (k === sr ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>" + statsLine() + "</div>";
    return h;
  }

  const W_ITEMS = [["steps", "👟 Steps"], ["cal", "🍽 Calories"], ["pro", "🥩 Protein"], ["water", "💧 Water"], ["supp", "💊 Supplements"], ["ex", "💪 Exercise"], ["buttons", "Quick buttons (+8 oz water, supplements taken)"]];
  function widgetCfg() { const d = { steps: true, cal: true, pro: false, water: true, supp: true, ex: true, buttons: true }; return Object.assign(d, DB.settings.widget || {}); }
  function fmtTime(hm) { const [h, m] = hm.split(":").map(Number); return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? " am" : " pm"); }
  function remindCfg() { return Object.assign({ on: true, t1: "18:00", t2: "20:00", vit: true, t3: "18:30" }, DB.settings.remind || {}); }
  // ---------- notifications (sent by the Mader Steps app) ----------
  const N_TOPICS = {
    exercise: { icon: "💪", label: "Exercise", cond: "only if you have not exercised or logged a walk (skipped on rest days and Fuck it days)", title: "Time to exercise 💪", msg: "You haven't exercised yet today. Today's plan: {plan}. A walk counts too." },
    vitamins: { icon: "💊", label: "Vitamins", cond: "only if supplements are not checked off", title: "Vitamin time 💊", msg: "Remember to take your vitamins today. Tap here and check them off once you do." },
    water: { icon: "💧", label: "Water", cond: "only if you are under your water goal", title: "Drink some water 💧", msg: "You've had {water} so far. {waterLeft} to go today." },
    steps: { icon: "👟", label: "Steps", cond: "only if you are under your step goal", title: "Get your steps in 👟", msg: "You're at {steps} steps. {stepsLeft} more to reach your goal." },
    food: { icon: "🍽", label: "Log food", cond: "only if nothing is logged yet today", title: "Log your food 🍽", msg: "Nothing logged yet today. Take a minute to add your meals." },
    weighin: { icon: "⚖️", label: "Weigh-in", cond: "only if you have not weighed in today", title: "Weigh-in time ⚖️", msg: "Step on the scale and log your weight in Fit Journey." },
    always: { icon: "🔔", label: "Custom", cond: "always sends", title: "Fit Journey", msg: "Your reminder." },
  };
  const DAYS7 = ["S", "M", "T", "W", "T", "F", "S"], DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const allDays = () => [true, true, true, true, true, true, true];
  function nItem(id, on, topic, time, days) { const t = N_TOPICS[topic]; return { id, on, topic, title: t.title, msg: t.msg, time, days: days || allDays() }; }
  function notifDefaults() {
    const r = remindCfg();
    return { on: true, list: [
      nItem("ex1", r.on, "exercise", r.t1),
      nItem("vit1", r.vit, "vitamins", r.t3),
      Object.assign(nItem("ex2", r.on, "exercise", r.t2), { title: "Not much time left ⏰", msg: "There's not much time left to exercise today, so you'd better get started now." }),
      nItem("wat1", false, "water", "14:00"),
      nItem("stp1", false, "steps", "19:00"),
      nItem("food1", false, "food", "20:30"),
      nItem("wt1", false, "weighin", "07:00", [false, true, false, false, false, false, false]),
    ] };
  }
  function notifCfg() { if (!DB.settings.notifs || !Array.isArray(DB.settings.notifs.list)) DB.settings.notifs = notifDefaults(); return DB.settings.notifs; }
  function daysText(d) {
    const n = d.filter(Boolean).length;
    if (n === 7) return "Every day";
    if (n === 0) return "No days";
    if (n === 5 && !d[0] && !d[6]) return "Weekdays";
    if (n === 2 && d[0] && d[6]) return "Weekends";
    return d.map((x, i) => (x ? DAYN[i] : "")).filter(Boolean).join(", ");
  }
  function remindSettings() {
    let h = '<div class="card"><h2>🔔 Notifications</h2>';
    if (!MS) return h + '<p class="muted">Notifications come from the <a href="' + STEPS_APK + '" target="_blank" rel="noopener">Mader Steps Android app</a>, because a web page cannot send notifications on a schedule. Install it and open Fit Journey from its icon to set them up.</p></div>';
    if (!MS.setNotifications) return h + '<p class="muted">Update Mader Steps to the latest version to set up notifications here.</p></div>';
    const c = notifCfg();
    if (MS.notificationsAllowed && !MS.notificationsAllowed()) h += '<div class="dietnote">Notifications are turned off for Mader Steps in your phone settings. Turn them on in Settings → Apps → Mader Steps → Notifications.</div>';
    h += '<label class="switch"><input type="checkbox" id="nAll"' + (c.on ? " checked" : "") + "> <span><b>All notifications</b></span></label>";
    h += '<div class="nlist' + (c.on ? "" : " off") + '">';
    c.list.forEach((n, i) => {
      const t = N_TOPICS[n.topic] || N_TOPICS.always;
      h += '<div class="nrow"><input type="checkbox" class="nOn" data-i="' + i + '"' + (n.on ? " checked" : "") + ' aria-label="On">' +
        '<div class="nbody tap" data-a="nEdit" data-v="' + i + '"><div class="exn">' + t.icon + " " + esc(n.title) + '</div><div class="muted small">' + fmtTime(n.time) + " · " + daysText(n.days) + " · " + esc(t.label) + "</div></div>" +
        '<button class="btn ghost nedit" data-a="nEdit" data-v="' + i + '">Edit</button></div>';
    });
    h += "</div>";
    h += '<div class="row gap"><button class="btn" data-a="nAdd"' + (c.list.length >= 24 ? " disabled" : "") + '>+ Add notification</button><button class="btn ghost" data-a="nReset">Reset to defaults</button></div>';
    h += '<p class="muted small">Android may deliver a notification a few minutes late while the phone is idle.</p></div>';
    return h;
  }
  function nEditModal(i) {
    const c = notifCfg(), isNew = i < 0;
    const n = isNew ? nItem("n" + Date.now().toString(36), true, "always", "12:00") : JSON.parse(JSON.stringify(c.list[i]));
    MCTX = { kind: "notif", i, n };
    const t = N_TOPICS[n.topic] || N_TOPICS.always;
    let h = "<h2>" + (isNew ? "New notification" : "Edit notification") + "</h2>" +
      '<label class="field">Topic<select id="neTopic" class="psel">' + Object.keys(N_TOPICS).map((k) => '<option value="' + k + '"' + (k === n.topic ? " selected" : "") + ">" + N_TOPICS[k].icon + " " + N_TOPICS[k].label + "</option>").join("") + "</select></label>" +
      '<div class="muted small" id="neCond">Sends ' + esc(t.cond) + ".</div>" +
      '<label class="field">Title<input id="neTitle" maxlength="60" value="' + esc(n.title) + '"></label>' +
      '<label class="field">Message<textarea id="neMsg" rows="3" maxlength="240">' + esc(n.msg) + "</textarea></label>" +
      '<div class="muted small">You can include {plan}, {steps}, {stepsLeft}, {water} or {waterLeft} and they fill in when the notification is sent.</div>' +
      '<label class="field">Time<input id="neTime" type="time" value="' + n.time + '"></label>' +
      '<div class="label">Days</div><div class="daychips">' + DAYS7.map((d, k) => '<button class="daychip' + (n.days[k] ? " on" : "") + '" data-a="neDay" data-v="' + k + '" aria-label="' + DAYN[k] + '">' + d + "</button>").join("") + "</div>" +
      '<button class="btn wide green" data-a="neSave">Save</button>' +
      '<button class="btn wide ghost" data-a="neTest">Send a test now</button>' +
      (isNew ? "" : '<button class="btn wide ghost danger" data-a="neDel">Delete this notification</button>');
    openModal(h);
  }
  function readNotifForm() {
    const n = MCTX.n;
    n.topic = $("#neTopic").value; n.title = $("#neTitle").value.trim() || N_TOPICS[n.topic].title;
    n.msg = $("#neMsg").value.trim() || N_TOPICS[n.topic].msg; n.time = $("#neTime").value || "12:00";
    return n;
  }
  function widgetSettings() {
    const c = widgetCfg();
    let h = '<div class="card"><h2>📱 Home screen widget</h2>';
    if (!MS) return h + '<p class="muted">Install the <a href="' + STEPS_APK + '" target="_blank" rel="noopener">Mader Steps Android app</a> to count steps automatically and add a Fit Journey widget to your home screen. Then open Fit Journey from its icon and move your data over with Backup and Restore below.</p></div>';
    h += '<p class="muted">Long-press your home screen, tap Widgets, and add <b>Fit Journey today</b> from Mader Steps. Drag its edges to resize: short widgets show one line of icons, taller ones show rows with progress bars. Choose what it shows:</p>';
    W_ITEMS.forEach(([k, l]) => { h += '<label class="switch"><input type="checkbox" class="wcfg" data-k="' + k + '"' + (c[k] ? " checked" : "") + "> <span>" + l + "</span></label>"; });
    h += '<div class="row gap"><button class="btn ghost" data-a="msOpen">Open Mader Steps</button><button class="btn ghost" data-a="msSite">Switch Fit Journey link</button></div></div>';
    return h;
  }
  function fuckitCard(d) {
    if (d.fuckit) return '<div class="card fiCard on"><div class="row"><div><div class="fiT">🍕 ' + FI_NAME + '</div><div class="small">Enjoy it. It shows purple on every calendar and pauses your streaks instead of breaking them. Back at it tomorrow.</div></div><button class="btn ghost" data-a="fuckit">Undo</button></div></div>';
    return '<button class="btn wide fiBtn" data-a="fuckit">🍕 Make today ' + (/^[aeiou]/i.test(FI_NAME) ? "an " : "a ") + FI_NAME + "</button>";
  }
  function stepsCard(d) {
    const n = stepsOf(d), g = stepGoal(), pct = Math.min(100, Math.round((n / g) * 100));
    const mi = stepMiles(n);
    let h = '<div class="card stepcard"><div class="row"><div><div class="label">👟 Steps</div><div class="big">' + fmtN(n) + " <small>/ " + fmtN(g) + "</small></div></div>" +
      '<div class="r">' + (n >= g ? '<span class="tag green">Goal met</span>' : '<span class="muted">' + fmtN(g - n) + " to go</span>") + "</div></div>" +
      '<div class="bar"><div class="fill steps" style="width:' + pct + '%"></div></div>' +
      '<div class="muted small">' + mi.toFixed(2) + " mi · about " + fmtN(metBurn(3.3, n / 100, weightLbOn(S.date))) + " cal (not added to your calorie budget, so logged walks are not counted twice)</div>";
    if (MS) h += '<div class="muted small">Counted automatically by Mader Steps' + (S.date === today() ? ". Updates when you open Fit Journey." : ".") + "</div>";
    else h += '<div class="muted small">Steps are counted only by the Mader Steps app. Open Fit Journey from the Fit Journey icon it adds to see your steps here. <a href="' + STEPS_APK + '" target="_blank" rel="noopener">Get Mader Steps</a></div>';
    return h + "</div>";
  }
  function statsStart() {
    const t = today(), r = S.sRange, start = DB.settings.startDate;
    let st = start;
    if (r === "MTD") st = t.slice(0, 8) + "01";
    else if (r === "YTD") st = t.slice(0, 5) + "01-01";
    else if (/^\d+$/.test(r)) st = addDays(t, -(+r - 1));
    return st < start ? start : st;
  }
  function statsLine() {
    const st = statsStart(), t = today();
    let ex = 0, cal = 0, dry = 0, n = 0, run = 0, longest = 0;
    for (let x = st; x <= t; x = addDays(x, 1)) {
      n++; const d = peekDay(x);
      const ok = isActive(d) || d.rest;
      if (d.fuckit) {} else if (ok) { ex++; run++; longest = Math.max(longest, run); } else if (x !== t) run = 0;
      if ((d.food && d.food.length) && netCal(d, x) <= DB.settings.calGoal) cal++;
      if (drinkCount(d) === 0) dry++;
    }
    let streak = 0;
    for (let x = t; x >= DB.settings.startDate; x = addDays(x, -1)) {
      const d = peekDay(x);
      if (d.fuckit) continue;
      if (isActive(d) || d.rest) streak++;
      else if (x === t) continue;
      else break;
    }
    const of = (v) => v + '<small> / ' + n + "</small>";
    return '<div class="stats stats3">' +
      stat(n, "total days") +
      stat(streak, "current workout streak") +
      stat(longest, "longest workout streak") +
      "<div><b>" + of(ex) + "</b><span>exercise days (incl. rest)</span></div>" +
      "<div><b>" + of(cal) + "</b><span>days under calorie goal</span></div>" +
      "<div><b>" + of(dry) + "</b><span>alcohol-free days</span></div></div>" + extraStats(st, t);
  }
  function habitStats(st, t) {
    let n = 0, wDays = 0, oz = 0, logged = 0, sp = 0, stDays = 0, stTot = 0, stLogged = 0;
    for (let x = st; x <= t; x = addDays(x, 1)) {
      const d = peekDay(x), w = waterOz(d); n++;
      if (w) { logged++; oz += w; } if (w >= waterGoal()) wDays++; if (d.supp) sp++;
      const sn = stepsOf(d); if (sn) { stLogged++; stTot += sn; } if (sn >= stepGoal()) stDays++;
    }
    const stepHtml = stLogged ? '<h3>Steps</h3><div class="stats stats3">' + stat(stDays + "/" + n, "days step goal met") + stat(fmtN(stTot / stLogged), "avg steps (days logged)") + stat(stepMiles(stTot).toFixed(1), "miles walked (steps)") + "</div>" : "";
    if (!logged && !sp) return stepHtml;
    return '<h3>Water and supplements</h3><div class="stats stats3">' + stat(wDays + "/" + n, "days water goal met") + stat(logged ? Math.round(oz / logged) + " oz" : "-", "avg water (days logged)") + stat(sp + "/" + n, "supplement days") + "</div>" + stepHtml;
  }
  function extraStats(st, t) {
    // weight
    const sorted = DB.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const before = sorted.filter((w) => w.date < st).pop();
    const ws = (before && st > DB.settings.startDate ? [before] : []).concat(sorted.filter((w) => w.date >= st));
    let wHtml = "";
    if (ws.length >= 2) {
      const lost = ws[0].lb - ws[ws.length - 1].lb;
      const wk = lost / Math.max(1, daysBetween(ws[0].date, ws[ws.length - 1].date) / 7);
      wHtml = stat('<span class="' + (lost >= 0 ? "ok" : "bad") + '">' + (lost >= 0 ? "−" : "+") + Math.abs(lost).toFixed(1) + "</span>", "lb " + (lost >= 0 ? "lost" : "gained")) +
        stat((wk >= 0 ? "−" : "+") + Math.abs(wk).toFixed(1), "lb per week (avg)") + stat(ws[ws.length - 1].lb, "latest weight");
    } else wHtml = '<p class="muted span3">Log two weigh-ins to see weight progress.</p>';
    // nutrition and activity
    let logged = 0, eaten = 0, net = 0, prot = 0, miles = 0, mins = 0, burn = 0;
    for (let x = st; x <= t; x = addDays(x, 1)) {
      const d = peekDay(x);
      (d.walks || []).forEach((w) => { miles += w.miles || 0; mins += w.min || 0; });
      burn += burned(d, x);
      if (d.food && d.food.length && x < t) { logged++; eaten += totalCal(d); net += netCal(d, x); prot += protein(d); }
    }
    const avg = (v) => (logged ? Math.round(v / logged) : 0);
    const pAvg = avg(prot), pGoal = DB.settings.proteinGoal;
    const nHtml = logged
      ? stat(avg(eaten).toLocaleString(), "avg calories eaten / day") + stat(avg(net).toLocaleString() + '<small> / ' + DB.settings.calGoal.toLocaleString() + "</small>", "avg net calories / day") +
        stat('<span class="' + (pAvg >= pGoal * 0.9 ? "ok" : "bad") + '">' + pAvg + '</span><small> / ' + pGoal + " g</small>", "avg protein / day")
      : '<p class="muted span3">Averages appear after your first full day of logging.</p>';
    const hrs = Math.floor(mins / 60), mm = Math.round(mins % 60);
    const aHtml = stat(miles.toFixed(1), "miles walked") + stat((hrs ? hrs + "h " : "") + mm + "m", "walking time") + stat(burn.toLocaleString(), "exercise calories burned");
    return '<h3>Weight</h3><div class="stats stats3">' + wHtml + '</div><h3>Nutrition <small class="muted">(completed days)</small></h3><div class="stats stats3">' + nHtml + '</div><h3>Activity</h3><div class="stats stats3">' + aHtml + "</div>" + habitStats(st, t);
  }

  const W_RANGES = [["MTD", "MTD"], ["YTD", "YTD"], ["1Y", "1 yr"], ["2Y", "2 yr"], ["3Y", "3 yr"], ["ALL", "All"]];
  function rangeStart(r) {
    const t = parse(today());
    if (r === "MTD") return iso(new Date(t.getFullYear(), t.getMonth(), 1));
    if (r === "YTD") return iso(new Date(t.getFullYear(), 0, 1));
    if (r === "1Y" || r === "2Y" || r === "3Y") { const n = +r[0]; return iso(new Date(t.getFullYear() - n, t.getMonth(), t.getDate())); }
    return null;
  }
  function weightChart(big) {
    const all = DB.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const r = S.wRange || "ALL";
    let h = '<div class="chips wr">' + W_RANGES.map(([k, l]) => '<button class="chip ' + (r === k ? "on" : "") + '" data-a="wRange" data-v="' + k + '">' + l + "</button>").join("") + "</div>";
    if (!all.length) return h + '<p class="muted">Weigh in once a week, same time of day, for an honest trend.</p>';
    const start = rangeStart(r) || all[0].date;
    const end = today() > all[all.length - 1].date ? today() : all[all.length - 1].date;
    const pts = all.filter((p) => p.date >= start && p.date <= end);
    if (!pts.length) return h + '<p class="muted">No weigh-ins in this time frame yet.</p>';
    const W = 340, H = big ? 250 : 170, L = 34, Rt = big ? 18 : 10, T = big ? 20 : 10, B = 26;
    const ys = pts.map((p) => p.lb);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 4) { const m = (hi + lo) / 2; lo = m - 2; hi = m + 2; }
    lo = Math.floor(lo - 0.5); hi = Math.ceil(hi + 0.5);
    const span = Math.max(1, daysBetween(start, end));
    const x = (d) => L + (daysBetween(start, d) / span) * (W - L - Rt);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 3; i++) {
      const v = lo + ((hi - lo) * i) / 3, yy = y(v).toFixed(1);
      g += '<line class="gl" x1="' + L + '" x2="' + (W - Rt) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (L - 4) + '" y="' + (+yy + 3) + '" text-anchor="end">' + v.toFixed(0) + "</text>";
    }
    const lbl = (d) => { const p = parse(d); return span > 400 ? MONTHS[p.getMonth()] + " '" + String(p.getFullYear()).slice(2) : MONTHS[p.getMonth()] + " " + p.getDate(); };
    g += '<text x="' + L + '" y="' + (H - 6) + '">' + lbl(start) + '</text><text x="' + (W - Rt) + '" y="' + (H - 6) + '" text-anchor="end">' + lbl(end) + "</text>";
    if (span > 20) { const mid = addDays(start, Math.round(span / 2)); g += '<text x="' + x(mid).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + lbl(mid) + "</text>"; }
    const path = pts.map((p, i) => (i ? "L" : "M") + x(p.date).toFixed(1) + " " + y(p.lb).toFixed(1)).join(" ");
    const dots = pts.length <= 60 ? pts.map((p) => '<circle cx="' + x(p.date).toFixed(1) + '" cy="' + y(p.lb).toFixed(1) + '" r="3"><title>' + p.lb + " lb, " + fmtDate(p.date) + "</title></circle>").join("") : "";
    const first = pts[0], last = pts[pts.length - 1];
    const ch = (last.lb - first.lb).toFixed(1);
    const summary = pts.length > 1
      ? '<div class="stats wstats"><div><b>' + first.lb + '</b><span>start</span></div><div><b>' + last.lb + '</b><span>latest</span></div><div><b class="' + (ch <= 0 ? "ok" : "bad") + '">' + (ch > 0 ? "+" : "") + ch + "</b><span>lb change</span></div><div><b>" + Math.min(...ys) + "</b><span>lowest</span></div></div>"
      : '<p class="muted">Only one weigh-in in this time frame.</p>';
    const labels = big && pts.length <= 14 ? pts.map((p) => '<text class="pl" x="' + Math.min(W - 14, Math.max(L + 14, x(p.date))).toFixed(1) + '" y="' + (y(p.lb) - 7).toFixed(1) + '" text-anchor="middle">' + p.lb + "</text>").join("") : "";
    return h + '<svg class="wchart' + (big ? "" : " tapchart") + '"' + (big ? "" : ' data-a="weightHistory"') + ' viewBox="0 0 ' + W + " " + H + '">' + g + '<path d="' + path + '"/>' + dots + labels + "</svg>" +
      (big ? "" : '<p class="muted center">Tap the chart for your full weigh-in history</p>') + summary;
  }

  // Monday-to-Monday tracking
  function mondayBefore(date) { // most recent Monday strictly before date
    let d = addDays(date, -1);
    while (parse(d).getDay() !== 1) d = addDays(d, -1);
    return d;
  }
  function weightOnOrBefore(all, date) { let r = null; all.forEach((w) => { if (w.date <= date) r = w; }); return r; }
  function mondayCard(all) {
    if (all.length < 2) return "";
    const last = all[all.length - 1];
    const mon = mondayBefore(last.date);
    const ref = weightOnOrBefore(all, mon);
    let h = '<div class="card monday"><div class="label">Since Monday</div>';
    if (!ref || ref.date === last.date) h += '<p class="muted">No weigh-in on or before ' + esc(fmtDate(mon)) + " to compare yet.</p>";
    else {
      const ch = last.lb - ref.lb;
      h += '<div class="row"><div class="big ' + (ch <= 0 ? "ok" : "bad") + '">' + (ch > 0 ? "+" : "") + ch.toFixed(1) + ' lb</div><div class="muted r">' + ref.lb + " → " + last.lb + "</div></div>" +
        '<div class="muted">' + (ch <= 0 ? "Lost" : "Gained") + " since " + (ref.date === mon ? esc(fmtDate(mon)) : esc(fmtDate(ref.date)) + " (no weigh-in on " + esc(fmtDate(mon)) + ")") + ", through " + esc(fmtDate(last.date)) + "</div>";
    }
    // Monday-to-Monday history
    const mondays = all.filter((w) => parse(w.date).getDay() === 1);
    if (mondays.length >= 2) {
      h += '<h3>Monday to Monday</h3>';
      mondays.slice().reverse().forEach((w, i, arr) => {
        const prev = arr[i + 1]; if (!prev) return;
        const c = w.lb - prev.lb;
        h += '<div class="li"><div>' + esc(fmtDate(prev.date)) + " → " + esc(fmtDate(w.date)) + '</div><div class="r"><b class="' + (c <= 0 ? "ok" : "bad") + '">' + (c > 0 ? "+" : "") + c.toFixed(1) + " lb</b></div></div>";
      });
    }
    return h + "</div>";
  }

  function weightHistoryModal() {
    MCTX = { kind: "weight" };
    const all = DB.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    let h = "<h2>⚖️ Weigh-in history</h2>" + mondayCard(all) + weightChart(true);
    if (all.length >= 2) {
      const first = all[0], last = all[all.length - 1];
      const weeks = Math.max(1, daysBetween(first.date, last.date) / 7);
      const rate = (last.lb - first.lb) / weeks;
      h += '<p class="center"><b class="' + (rate <= 0 ? "ok" : "bad") + '">' + (rate > 0 ? "+" : "") + rate.toFixed(1) + " lb per week</b> <span class=\"muted\">average since your first weigh-in (" + esc(fmtDate(first.date)) + ")</span></p>";
    }
    h += "<h3>All weigh-ins (" + all.length + ")</h3>";
    if (!all.length) h += '<p class="muted">No weigh-ins yet. Log one on the Today screen.</p>';
    all.slice().reverse().forEach((w, i, arr) => {
      const prev = arr[i + 1];
      const ch = prev ? w.lb - prev.lb : null;
      h += '<div class="li"><div><div><b>' + w.lb + ' lb</b></div><div class="muted">' + esc(fmtDate(w.date)) + " " + parse(w.date).getFullYear() + '</div></div><div class="r">' +
        (ch == null ? '<span class="muted">start</span>' : '<span class="' + (ch <= 0 ? "ok" : "bad") + '">' + (ch > 0 ? "+" : "") + ch.toFixed(1) + "</span>") +
        '<button class="x" data-a="delWeight" data-v="' + w.date + '">✕</button></div></div>';
    });
    openModal(h);
  }

  function backupBanner() {
    const lb = DB.settings.lastBackup;
    const since = lb ? daysBetween(lb.slice(0, 10), today()) : daysBetween(DB.settings.startDate, today());
    const hasData = Object.keys(DB.days).length > 0;
    if (!hasData || since < 14) return "";
    return '<div class="banner" data-a="backup">' + (lb ? "Last backup was " + since + " days ago." : "You have not backed up yet.") + " Tap to back up now.</div>";
  }

  // ---------- exercise timers ----------
  function parseSecs(rx) {
    const m = /(\d+)(?:\s*-\s*\d+)?\s*(sec|min)\b/i.exec(rx || "");
    if (!m) return 0;
    return +m[1] * (m[2].toLowerCase() === "min" ? 60 : 1);
  }
  const TIMERS = {};
  function tLeft(t) { return t.running ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.remaining; }
  function tLabel(t) {
    if (t.finished) return "✓ Done";
    const left = Math.ceil(tLeft(t));
    const txt = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
    return (t.running ? "⏸ " : "▶ ") + txt;
  }
  function timerHtml(key, secs) {
    const t = TIMERS[key] || { total: secs, remaining: secs, running: false };
    const id = "t_" + key.replace(/[^a-z0-9]/gi, "_");
    return '<div class="timer"><button class="tbtn ' + (t.running ? "run" : t.finished ? "fin" : "") + '" id="' + id + '" data-a="tToggle" data-v="' + esc(key) + '" data-s="' + secs + '">' + tLabel(t) +
      '</button><button class="treset" data-a="tReset" data-v="' + esc(key) + '" data-s="' + secs + '" aria-label="Reset timer">↺ Reset</button></div>';
  }
  let actx = null, wakeLock = null, tickHandle = null;
  function unlockAudio() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (e) {}
  }
  function beep() {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 500]);
    if (!actx) return;
    const now = actx.currentTime;
    [0, 0.45, 0.9].forEach((off, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "square"; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, now + off);
      g.gain.exponentialRampToValueAtTime(0.4, now + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + (i === 2 ? 0.6 : 0.3));
      o.connect(g).connect(actx.destination); o.start(now + off); o.stop(now + off + 0.65);
    });
  }
  function applyScreenOn() { keepAwake(!document.hidden && DB.settings.keepScreenOn !== false); }
  async function keepAwake(on) {
    if (MS && MS.keepScreenOn) { try { MS.keepScreenOn(!!on); } catch (e) {} return; }
    try {
      if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => (wakeLock = null)); }
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }
  function paintTimer(key) {
    const el = document.getElementById("t_" + key.replace(/[^a-z0-9]/gi, "_"));
    const t = TIMERS[key];
    if (el && t) { el.textContent = tLabel(t); el.className = "tbtn " + (t.running ? "run" : t.finished ? "fin" : ""); }
  }
  function tick() {
    let any = false;
    for (const key in TIMERS) {
      const t = TIMERS[key];
      if (!t.running) continue;
      if (Date.now() >= t.endAt) { t.running = false; t.remaining = 0; t.finished = true; beep(); }
      else any = true;
      paintTimer(key);
    }
    if (!any) { clearInterval(tickHandle); tickHandle = null; }
  }
  function toggleTimer(key, secs) {
    unlockAudio();
    const t = (TIMERS[key] = TIMERS[key] || { total: secs, remaining: secs, running: false });
    if (t.running) { t.remaining = tLeft(t); t.running = false; paintTimer(key); return; }
    if (t.finished || t.remaining <= 0) { t.remaining = t.total; t.finished = false; }
    for (const k in TIMERS) if (k !== key && TIMERS[k].running) { TIMERS[k].remaining = tLeft(TIMERS[k]); TIMERS[k].running = false; paintTimer(k); }
    t.endAt = Date.now() + t.remaining * 1000; t.running = true;
    paintTimer(key);
    if (!tickHandle) tickHandle = setInterval(tick, 250);
  }
  function resetTimer(key, secs) {
    TIMERS[key] = { total: secs, remaining: secs, running: false };
    paintTimer(key);
  }

  function viewWorkout() {
    const d = peekDay(S.date);
    const w = d.workout || {};
    const plan = buildPlan(S.date);
    const sug = suggestType(S.date);
    let h = header("Workout", true);
    const curLv = w.done && w.level ? w.level : DB.settings.level || "novice";
    h += '<div class="card lvcard"><label class="plabel">Fitness level<select id="lvSel" class="psel">' + [["beginner", "Beginner (2 sets, ~20 min)"], ["novice", "Novice (3 sets, ~30 min)"], ["advanced", "Advanced (4 sets + finisher, ~40 min)"]].map(([k, l]) => '<option value="' + k + '"' + (k === curLv ? " selected" : "") + ">" + l + "</option>").join("") + "</select></label>" +
      (w.done ? '<div class="muted">This completed workout keeps the level it was done at.</div>' : "") +
      '<div class="muted">⭐ Tap the star on any exercise to favorite it. Favorites show up at least once a week.' + (favList().length ? " You have " + favList().length + " favorite" + (favList().length === 1 ? "" : "s") + "." : "") + "</div></div>";
    h += '<div class="card"><div class="label">Session type ' + (w.type || d.rest ? "" : '<span class="tag gray">suggested</span>') + '</div><div class="chips">';
    ["strengthA", "strengthB", "yoga", "mobility", "rest"].forEach((t) => {
      h += '<button class="chip ' + (plan.type === t ? "on" : "") + '" data-a="setType" data-v="' + t + '">' + TYPE_SHORT[t] + (t === sug ? " ★" : "") + "</button>";
    });
    h += '</div><p class="muted">★ = app suggestion based on this week (3 strength, 2 yoga, 1 flexibility, 1 floating rest day). Log your walks (treadmill or outside) in My Walks; any walk counts as exercise.</p>';
    h += '<label class="switch"><input type="checkbox" data-a="heel" ' + (w.heelSore ? "checked" : "") + '> <span>Heel is sore today (removes standing and impact moves)</span></label>';
    h += '<div class="row gap"><button class="btn ghost" data-a="shuffle">↻ Different exercises</button></div></div>';

    h += walkCard(S.date);
    const checks = w.checks || {};
    const anyCk = Object.keys(checks).some((x) => checks[x]);
    let doneCal = 0; plan.blocks.forEach((b) => b.items.forEach((i) => { if (checks[i.key]) doneCal += i.cal; }));
    const walkCal = (d.walks || []).reduce((a, x) => a + x.cal, 0);
    const wkCal = w.done ? (w.cal != null ? w.cal : plan.burn) : doneCal;
    h += '<div class="card daytotal"><div class="dtl">🔥 Exercise calories today</div><div class="dtn">' + (wkCal + walkCal).toLocaleString() + '<small> cal</small></div>' +
      '<div class="muted small">' + (w.done ? "Workout " + wkCal : anyCk ? "Checked so far " + wkCal : "Workout not started") + " · walks " + walkCal + " · full plan about " + plan.burn + " cal / " + plan.totMin + " min</div></div>";
    h += '<div class="card"><h2>' + esc(plan.title) + "</h2>" + '<div class="muted">🔥 about ' + plan.burn + " cal for the full plan (" + plan.totMin + " min). Tap the sets/reps on any exercise to change them.</div>" + (plan.note ? '<p class="muted">' + esc(plan.note) + "</p>" : "");
    plan.blocks.forEach((b) => {
      h += '<h3>' + esc(b.name) + "</h3>";
      b.items.forEach((itm) => {
        const ex = EX[itm.id];
        const k = itm.key;
        const on = checks[k];
        h += '<div class="ex ' + (on ? "done" : "") + '"><button class="ck" data-a="check" data-v="' + k + '">' + (on ? "✓" : "") + '</button><div class="exb"><div class="exhead"><div class="exn">' + esc(ex.n) + '</div><button class="star' + (favList().includes(itm.id) ? " on" : "") + '" data-a="fav" data-v="' + itm.id + '" aria-label="Favorite">' + (favList().includes(itm.id) ? "★" : "☆") + '</button></div><button class="rx rxbtn" data-a="editEx" data-v="' + k + '">' + esc(itm.rx) + (itm.edited ? " ✎" : " ✎") + '<span class="excal">≈ ' + itm.cal + " cal</span></button>" + (itm.secs ? timerHtml(S.date + "|" + k + "|" + itm.secs, itm.secs) : "") + '<details><summary>How to</summary><p>' + esc(ex.c) + '</p><a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.n.replace(/\(.*?\)/g, "") + " exercise form") + '">Watch a demo video ↗</a></details></div></div>';
      });
    });
    h += '<button class="btn wide addex" data-a="addEx">➕ Add an exercise</button>';
    h += "</div>";
    if (plan.type === "rest" && !(w.extra && w.extra.length)) {
      h += d.rest ? '<button class="btn wide blue" data-a="rest">✓ Rest day logged (tap to undo)</button>' : '<button class="btn wide blue" data-a="rest">Log rest day</button>';
    } else {
      h += w.done ? '<button class="btn wide green" data-a="complete">✓ Workout complete (tap to undo)</button>' : '<button class="btn wide green" data-a="complete">Mark workout complete</button>';
    }
    h += '<p class="muted center">Stop any exercise that causes sharp pain. Mild muscle effort is fine; joint pain is not.</p>';
    return h;
  }


  // ---------- exercise calorie model ----------
  function exGroup(id) {
    const inP = (slot) => POOLS[slot] && Object.values(POOLS[slot]).some((l) => l.includes(id));
    if (/^y_/.test(id)) return "Yoga";
    if (["kneetuck", "bicycle", "seatedcurlpress", "supinelegs", "seatedtwist"].includes(id)) return "Cardio (low impact)";
    if (inP("core")) return "Core";
    if (inP("squat") || inP("lunge") || inP("hinge") || inP("squatHeel") || inP("hip")) return "Strength: legs and glutes";
    if (inP("pull") || inP("push") || inP("upper") || inP("arms")) return "Strength: upper body";
    if (inP("warm")) return "Warm-up";
    if (inP("flex") || ["doorway", "crossbody", "figure4", "childs", "hamstretch", "anklealpha", "footroll", "soleus", "calfstretch", "catcow"].includes(id)) return "Stretch and mobility";
    return "Other";
  }
  const GROUP_MET = { "Strength: legs and glutes": 5, "Strength: upper body": 4.5, Core: 3.8, "Cardio (low impact)": 4.5, "Warm-up": 3.5, Yoga: 2.8, "Stretch and mobility": 2.3, Other: 3.5 };
  const GROUP_REST = { "Strength: legs and glutes": 45, "Strength: upper body": 45, Core: 30, "Cardio (low impact)": 20 };
  function parseRx(rx) {
    rx = String(rx || "");
    const sm = /^(\d+)\s*(?:x|rounds?\s*x)\s*/i.exec(rx);
    const sets = sm ? +sm[1] : 1;
    const secs = parseSecs(rx);
    let reps = 0;
    if (!secs) {
      const rm = /(?:x\s*)?(\d+)(?:\s*-\s*(\d+))?(?:\s*\(cap|\s*each|\s*$|\s*[a-z(])/i.exec(rx.replace(/^(\d+)\s*x\s*/i, ""));
      reps = rm ? +(rm[2] || rm[1]) : 10;
    }
    const each = /each|one-sided/i.test(rx);
    return { sets, secs, reps, each: /each side if one-sided/i.test(rx) ? 0.5 : each ? 1 : 0 };
  }
  function rxText(e) {
    return (e.sets || 1) + " x " + (e.secs ? (e.secs >= 60 && e.secs % 60 === 0 ? e.secs / 60 + " min" : e.secs + " sec") : (e.reps || 10)) + (e.each ? " each side" : "");
  }
  function exCalc(id, p, lb) {
    const g = exGroup(id), met = GROUP_MET[g] || 3.5;
    const sideMult = 1 + (p.each || 0);
    const work = p.sets * (p.secs ? p.secs : p.reps * 3.5) * sideMult;
    const rest = Math.max(0, p.sets - 1) * (GROUP_REST[g] || 15);
    const min = (work + rest) / 60;
    return { cal: Math.max(1, metBurn(met, min, lb)), min };
  }
  function workoutCal(date) {
    const d = peekDay(date), w = d.workout || {}, plan = buildPlan(date), ch = w.checks || {};
    const any = Object.keys(ch).some((k) => ch[k]);
    let c = 0; plan.blocks.forEach((b) => b.items.forEach((i) => { if (!any || ch[i.key]) c += i.cal; }));
    return Math.round(c);
  }
  function refreshWorkoutCal(date) { PLAN_CACHE = {}; const w = day(date).workout; if (w && w.done) w.cal = workoutCal(date); }


  // ---------- add / edit exercise ----------
  function exForm(id, e, title, actions) {
    const p = e || defaultRx(id);
    return "<h2>" + esc(title) + "</h2>" +
      '<div class="row gap exform"><label class="field">Sets<input id="exSets" type="number" inputmode="numeric" min="1" max="10" value="' + (p.sets || 1) + '"></label>' +
      '<label class="field">Reps<input id="exReps" type="number" inputmode="numeric" min="0" max="100" value="' + (p.secs ? "" : p.reps || 10) + '" placeholder="-"></label>' +
      '<label class="field">or Seconds<input id="exSecs" type="number" inputmode="numeric" min="0" max="3600" step="5" value="' + (p.secs || "") + '" placeholder="-"></label></div>' +
      '<label class="switch"><input type="checkbox" id="exEach" ' + (p.each ? "checked" : "") + '> <span>Each side (left and right)</span></label>' +
      '<div class="excalc" id="exPrev"></div>' + actions;
  }
  function defaultRx(id) {
    const g = exGroup(id);
    if (TIMED.includes(id) || g === "Cardio (low impact)") return { sets: 3, secs: 30 };
    if (g === "Yoga") return { sets: 1, secs: 45 };
    if (g === "Stretch and mobility" || g === "Warm-up") return { sets: 1, secs: 60 };
    if (g === "Core") return { sets: 3, reps: 12 };
    return { sets: 3, reps: 10 };
  }
  function readExForm() {
    const n = (id) => { const v = parseInt($(id).value, 10); return isFinite(v) && v > 0 ? v : 0; };
    const secs = n("#exSecs");
    return { sets: Math.max(1, Math.min(10, n("#exSets") || 1)), secs, reps: secs ? 0 : n("#exReps") || 10, each: $("#exEach").checked };
  }
  function updateExPrev() {
    const el = $("#exPrev"); if (!el || !MCTX.exId) return;
    const e = readExForm(), c = exCalc(MCTX.exId, parseRx(rxText(e)), weightLbOn(S.date));
    el.innerHTML = "<b>" + esc(rxText(e)) + "</b> · about " + Math.max(1, Math.round(c.min)) + " min · <b>≈ " + c.cal + " cal</b>";
  }
  function addExModal() {
    const groups = {};
    Object.keys(EX).forEach((id) => { const g = exGroup(id); (groups[g] = groups[g] || []).push(id); });
    const order = ["Strength: legs and glutes", "Strength: upper body", "Core", "Cardio (low impact)", "Yoga", "Stretch and mobility", "Warm-up", "Other"];
    const first = MCTX.exId && EX[MCTX.exId] ? MCTX.exId : groups[order[0]].slice().sort((a, b) => EX[a].n.localeCompare(EX[b].n))[0];
    MCTX = { kind: "addEx", exId: first };
    const sel = '<select id="exPick" class="psel">' + order.filter((g) => groups[g]).map((g) => '<optgroup label="' + esc(g) + '">' + groups[g].slice().sort((a, b) => EX[a].n.localeCompare(EX[b].n)).map((id) => '<option value="' + id + '"' + (id === first ? " selected" : "") + ">" + esc(EX[id].n) + (favList().includes(id) ? " ★" : "") + "</option>").join("") + "</optgroup>").join("") + "</select>";
    openModal('<h2>➕ Add an exercise</h2><label class="plabel">Exercise' + sel + '</label><div id="exCue" class="muted small">' + esc(EX[first].c) + "</div>" +
      '<div id="exFormWrap">' + exForm(first, null, "", "") + "</div>" +
      '<button class="btn wide green" data-a="addExSave">Add to ' + esc(fmtDate(S.date)) + "</button>");
    updateExPrev();
  }
  function findItem(key) { let f = null; buildPlan(S.date).blocks.forEach((b) => b.items.forEach((i) => { if (i.key === key) f = i; })); return f; }
  function editExModal(key) {
    const itm = findItem(key); if (!itm) return;
    const p = parseRx(itm.rx);
    MCTX = { kind: "editEx", exId: itm.id, key, uid: itm.uid };
    openModal(exForm(itm.id, { sets: p.sets, reps: p.reps, secs: p.secs, each: p.each >= 1 }, EX[itm.id].n,
      '<button class="btn wide green" data-a="editExSave">Save</button>' +
      (itm.added ? '<button class="btn wide ghost danger" data-a="removeEx">Remove from this day</button>' : itm.edited ? '<button class="btn wide ghost" data-a="resetEx">Reset to the plan</button>' : "")));
    updateExPrev();
  }

  const PACES = [["2.5", "Easy · 2.5 mph"], ["3.0", "Moderate · 3"], ["3.5", "Brisk · 3.5"], ["4.0", "Fast · 4"]];
  const TERRAIN = [["0", "Flat"], ["2", "Rolling hills"], ["4", "Hilly"]];
  function walkKind() { return S.walkKind || DB.lastWalkKind || "treadmill"; }
  function readOutdoor() {
    const min = parseFloat($("#owMin").value) || 0, dist = parseFloat($("#owDist").value) || 0;
    const mph = dist > 0 && min > 0 ? Math.round((dist / (min / 60)) * 10) / 10 : parseFloat($("#owPace").value);
    return { min, mph, grade: parseFloat($("#owTer").value) || 0, dist };
  }
  function walkLine(w) {
    if (w.kind === "outdoor") {
      const pace = (PACES.find((p) => +p[0] === w.mph) || [0, w.mph + " mph"])[1].replace(/ ·.*/, "");
      const ter = (TERRAIN.find((t) => +t[0] === (w.grade || 0)) || [0, ""])[1];
      return ["🌳 Walk · " + w.min + " min · " + pace.toLowerCase(), (w.miles != null ? w.miles + " mi · " : "") + ter.toLowerCase() + " · logged " + esc(w.at || "")];
    }
    return ["🏃 Treadmill · " + w.min + " min · " + w.mph + " mph · " + w.incline + "% incline", (w.miles != null ? w.miles + " mi · " : "") + "logged " + esc(w.at || "")];
  }

  function colorsModal() {
    const mode = S.calMode, c = colorCfg(mode);
    const num = (id, v, lbl, step) => '<label class="field">' + lbl + '<input id="' + id + '" type="number" inputmode="decimal" step="' + (step || 1) + '" value="' + v + '"></label>';
    let h = "<h2>🎨 Tracker colors</h2>";
    if (mode === "exercise") {
      h += '<label class="field">Measure exercise by<select id="coBy" class="psel">' + [["done", "Workout done or walk logged"], ["min", "Minutes of exercise"], ["cal", "Calories burned"]].map(([k, l]) => '<option value="' + k + '"' + (c.by === k ? " selected" : "") + ">" + l + "</option>").join("") + "</select></label>";
      const u = c.by === "cal" ? "calories" : "minutes";
      h += c.by === "done" ? '<p class="muted">Green when you complete a workout or log a walk, blue for a rest day, red when the day is missed. Pick minutes or calories to set your own levels.</p>'
        : '<div class="row gap exform2">' + num("coG", c.g, "Green: at least (" + u + ")") + num("coY", c.y, "Yellow: at least (" + u + ")") + "</div>" +
          '<p class="muted">Below yellow is red. Minutes count your walks plus the workout exercises you checked off. A logged rest day stays blue unless you reach green.</p>';
    } else if (mode === "calories") {
      h += '<p class="muted">Compared with your net calories (eaten minus exercise credit) and your ' + DB.settings.calGoal + " goal.</p>" +
        '<div class="row gap exform2">' + num("coG", c.g, "Green: up to this many over goal") + num("coY", c.y, "Yellow: up to this many over goal") + "</div>" +
        '<p class="muted">Use a negative green number to require being under goal (for example −100). Anything past yellow is red.</p>';
    } else if (mode === "drinks") {
      h += '<div class="row gap exform2">' + num("coG", c.g, "Green: at most (drinks)") + num("coY", c.y, "Yellow: at most (drinks)") + "</div><p class=\"muted\">More than the yellow number is red.</p>";
    } else {
      h += '<div class="row gap exform2">' + num("coG", c.g, "Green: at least (% of goal)") + num("coY", c.y, "Yellow: at least (% of goal)") + "</div><p class=\"muted\">Below yellow is red. Your goal is set in Settings.</p>";
    }
    h += '<button class="btn wide green" data-a="colorsSave">Save colors</button><button class="btn wide ghost" data-a="colorsReset">Reset to defaults</button>';
    openModal(h);
  }
  function walkCard(date) {
    const d = peekDay(date), walks = d.walks || [], lb = weightLbOn(date);
    const last = DB.lastWalk || { min: 30, mph: 3.0, incline: 5 };
    const lo = DB.lastOutdoor || { min: 30, mph: 3.0, grade: 0 };
    const kind = walkKind();
    let h = '<div class="card walk-card"><div class="row"><h2>🚶 My Walks</h2>' + (walks.length ? '<span class="tag green">Counts as exercise</span>' : "") + "</div>";
    walks.forEach((w) => {
      const [t1, t2] = walkLine(w);
      h += '<div class="li"><div><div>' + t1 + '</div><div class="muted">' + t2 + '</div></div><div class="r"><b>🔥 ' + w.cal + '</b> <button class="x" data-a="delWalk" data-v="' + w.id + '" aria-label="Delete">✕</button></div></div>';
    });
    h += '<div class="seg walkseg"><button class="' + (kind === "treadmill" ? "on" : "") + '" data-a="walkKind" data-v="treadmill">🏃 Treadmill</button><button class="' + (kind === "outdoor" ? "on" : "") + '" data-a="walkKind" data-v="outdoor">🌳 Walk</button></div>';
    if (kind === "treadmill") {
      h += '<div class="row gap walkin"><label class="field">Minutes<input id="wkMin" type="number" inputmode="numeric" min="1" value="' + last.min + '"></label>' +
        '<label class="field">Speed mph<input id="wkMph" type="number" inputmode="decimal" step="0.1" min="0.5" value="' + last.mph + '"></label>' +
        '<label class="field">Incline %<input id="wkInc" type="number" inputmode="decimal" step="0.5" min="0" value="' + last.incline + '"></label></div>' +
        '<div class="row"><span class="muted" id="wkEst">≈ ' + walkBurn(last.min, last.mph, last.incline, lb) + ' cal burned</span><button class="btn green" data-a="addWalk">+ Log treadmill walk</button></div>';
    } else {
      const opt = (list, cur) => list.map(([v, l]) => '<option value="' + v + '"' + (+v === +cur ? " selected" : "") + ">" + l + "</option>").join("");
      h += '<div class="walkin2"><label class="field">Minutes<input id="owMin" type="number" inputmode="numeric" min="1" value="' + lo.min + '"></label>' +
        '<label class="field">Pace<select id="owPace" class="psel">' + opt(PACES, PACES.some((p) => +p[0] === lo.mph) ? lo.mph : 3) + "</select></label>" +
        '<label class="field">Terrain<select id="owTer" class="psel">' + opt(TERRAIN, lo.grade) + "</select></label>" +
        '<label class="field">Distance (mi, optional)<input id="owDist" type="number" inputmode="decimal" step="0.05" min="0" placeholder="sets the pace"></label></div>' +
        '<div class="row"><span class="muted" id="owEst">≈ ' + walkBurn(lo.min, lo.mph, lo.grade, lb) + ' cal burned</span><button class="btn green" data-a="addOutdoor">+ Log walk</button></div>' +
        '<p class="muted small">Logging a walk never adds steps. Steps come only from what the Mader Steps app counts, so a walk is never counted twice.</p>';
    }
    h += '<p class="muted">Any logged walk turns the day green on the Exercise calendar. Calories use your latest weigh-in (' + lb + " lb).</p></div>";
    return h;
  }

  const MEALS = ["Breakfast", "Lunch", "Dinner", "Snacks"];
  function viewFood() {
    const d = peekDay(S.date);
    let h = header("Food and Drinks", true);
    h += calCard(d, S.date, false);
    h += habitsCard(d);
    h += '<div class="row gap planbtns"><button class="btn plan" data-a="mealPlan">📋 Meal plan</button><button class="btn plan alt" data-a="pantry">🥕 What can I make?</button></div>';
    MEALS.forEach((m) => {
      const items = (d.food || []).filter((f) => f.meal === m);
      const sub = items.reduce((a, f) => a + f.cal, 0);
      h += '<div class="card meal meal-' + m.toLowerCase() + '"><div class="row"><h2>' + m + '</h2><span class="muted">' + sub + " cal</span></div>";
      items.forEach((f) => {
        h += '<div class="li edit" data-a="editFood" data-v="' + f.id + '"><div><div>' + esc(f.name) + ' <span class="pen">✎</span></div><div class="muted">' + fmtQty(f.qty) + " × " + esc(f.serving) + (f.p ? " · " + f.p + " g protein" : "") + '</div></div><div class="r"><b>' + f.cal + '</b><button class="x" data-a="delFood" data-v="' + f.id + '">✕</button></div></div>';
      });
      h += '<div class="row gap"><button class="btn ghost" data-a="addFood" data-v="' + m + '">+ Add to ' + m + '</button><button class="btn ghost" data-a="photoFood" data-v="' + m + '">📷 Photo</button></div></div>';
    });
    const drinks = d.drinks || [];
    h += '<div class="card meal meal-alcohol"><div class="row"><h2>Alcohol</h2><span class="muted">' + drinkCount(d) + " drinks · " + drinkCal(d) + " cal</span></div>";
    drinks.forEach((f) => {
      h += '<div class="li edit" data-a="editDrink" data-v="' + f.id + '"><div><div>' + esc(f.name) + ' <span class="pen">✎</span></div><div class="muted">' + fmtQty(f.qty) + " × " + esc(f.serving) + '</div></div><div class="r"><b>' + f.cal + '</b><button class="x" data-a="delDrink" data-v="' + f.id + '">✕</button></div></div>';
    });
    h += '<button class="btn ghost" data-a="addDrink">+ Add drink</button></div>';
    return h;
  }
  function habitsCard(d) {
    const w = waterOz(d), g = waterGoal(), pct = Math.min(100, Math.round((w / g) * 100));
    const cups = Math.max(1, Math.ceil(g / 16));
    let glasses = "";
    for (let i = 0; i < cups; i++) {
      const lvl = Math.max(0, Math.min(16, Math.floor((w - i * 16) / 8) * 8)); // 0, 8 or 16 oz
      glasses += '<span class="glass16' + (lvl === 16 ? " full" : lvl ? " half" : "") + '"><i style="height:' + (lvl / 16) * 100 + '%"></i></span>';
    }
    return '<div class="card habits"><div class="row"><h2>💧 Water</h2><span class="wnum"><b>' + w + "</b> / " + g + " oz</span></div>" +
      '<div class="glasses">' + glasses + '</div><div class="muted small">Each cup is 16 oz and fills halfway per 8 oz.</div>' +
      '<div class="bar"><div class="fill water" style="width:' + pct + '%"></div></div>' +
      (w >= g ? '<div class="ok small center">Goal reached! 🎉</div>' : '<div class="muted small center">' + (g - w) + " oz to go</div>") +
      '<div class="wbtns"><button class="btn ghost" data-a="water" data-v="-8">− 8</button><button class="btn wbtn" data-a="water" data-v="8">+ 8 oz</button><button class="btn wbtn" data-a="water" data-v="16">+ 16 oz</button><button class="btn wbtn" data-a="water" data-v="24">+ 24 oz</button></div>' +
      '<div class="suppRow' + (d.supp ? " on" : "") + '" data-a="supp"><span class="scheck">' + (d.supp ? "✓" : "") + '</span><div><b>💊 Supplements / vitamins</b><div class="muted small">' + (d.supp ? "Taken today. Tap to undo." : "Tap when you have taken them today.") + "</div></div></div></div>";
  }
  const fmtQty = (q) => (Math.round(q * 100) / 100).toString();

  // ---------- edit a logged food or drink ----------
  function editModal(kind, id) {
    const d = peekDay(S.date), list = kind === "food" ? d.food || [] : d.drinks || [];
    const f = list.find((x) => x.id === id); if (!f) return;
    const perCal = f.base ? f.base[2] : f.qty ? f.cal / f.qty : f.cal;
    const perP = f.base ? f.base[3] || 0 : f.qty ? (f.p || 0) / f.qty : f.p || 0;
    MCTX = { kind: "edit", ek: kind, id, perCal, perP, meal: f.meal };
    openModal('<h2>Edit ' + esc(f.name) + '</h2><div class="muted">' + esc(fmtDate(S.date)) + " · " + esc(f.serving) + " per serving</div>" +
      (kind === "food" ? '<div class="chips">' + MEALS.map((m) => '<button class="chip ' + (m === f.meal ? "on" : "") + '" data-a="emeal" data-v="' + m + '">' + m + "</button>").join("") + "</div>" : "") +
      '<div class="row gap"><label class="field">' + (kind === "food" ? "Servings" : "Drinks") + '<input id="eQty" type="number" inputmode="decimal" step="0.25" min="0" value="' + fmtQty(f.qty) + '"></label>' +
      '<label class="field">Calories (total)<input id="eCal" type="number" inputmode="numeric" min="0" value="' + f.cal + '"></label>' +
      (kind === "food" ? '<label class="field">Protein g<input id="eP" type="number" inputmode="numeric" min="0" value="' + (f.p || 0) + '"></label>' : "") + "</div>" +
      '<p class="muted">Changing servings recalculates calories' + (kind === "food" ? " and protein" : "") + ". You can also type an exact calorie number.</p>" +
      '<button class="btn wide green" data-a="saveEdit">Save changes</button><button class="btn wide red" data-a="' + (kind === "food" ? "delFood" : "delDrink") + '" data-v="' + id + '">Delete</button>');
  }

  const R_PRO = ["All", "Chicken", "Beef", "Pork", "Turkey", "Fish & Seafood", "Eggs", "Vegetarian", "Vegan"];
  const R_METH = ["All", "Stovetop", "Oven", "Slow Cooker", "Blackstone", "Grill", "Air Fryer", "Instant Pot", "Smoker", "Microwave", "No-cook"];
  const R_MEAL = ["All", "Breakfast", "Lunch", "Dinner", "Snack", "Appetizer"];
  const DIETS = [["Any", "No restriction"], ["keto", "Keto"], ["lowcarb", "Low-carb (20 g net carbs or less)"], ["hiPro", "High-protein (30 g+)"], ["gluten", "Gluten-free (celiac)"], ["dairy", "Dairy-free (lactose intolerance)"], ["egg", "Egg-free"], ["nut", "Nut-free (peanut and tree nut)"], ["shellfish", "Shellfish-free"], ["fish", "Fish-free"], ["soy", "Soy-free"]];
  const DIET_NOTE = { gluten: "Use certified gluten-free broth, seasonings and corn tortillas, and check labels for cross-contact.", dairy: "Butter and whey are excluded. Lactose-free milk or plant milk works in any recipe that calls for milk.", nut: "Check labels on sauces, granola and chocolate for nut warnings.", soy: "Soy sauce, teriyaki, tofu and edamame are excluded." };
  function dietOk(r, k) {
    if (!k || k === "Any") return true;
    if (k === "keto") return !!r.keto;
    if (k === "lowcarb") return !!r.lowcarb;
    if (k === "hiPro") return !!r.hiPro;
    return !!(r.free && r.free[k]);
  }
  function dietTags(r) {
    const out = [];
    if (r.keto) out.push("Keto");
    if (r.free) { if (r.free.gluten) out.push("Gluten-free"); if (r.free.dairy) out.push("Dairy-free"); if (r.free.egg) out.push("Egg-free"); if (r.free.nut) out.push("Nut-free"); if (r.free.soy) out.push("Soy-free"); }
    if (r.hiPro) out.push("High-protein");
    return out;
  }
  function dietSelect(id) {
    return '<select id="' + id + '" class="rsel">' + DIETS.map(([k, l]) => '<option value="' + k + '"' + (S.rf.diet === k ? " selected" : "") + ">" + l + "</option>").join("") + "</select>";
  }
  function recipeMatches(r) {
    const f = S.rf;
    if (f.pro === "Vegetarian" ? !r.veg : f.pro === "Vegan" ? !r.vegan : f.pro !== "All" && r.cat !== f.pro) return false;
    if (f.meth !== "All" && !r.m.includes(f.meth)) return false;
    if (f.meal !== "All" && !(r.meal || []).includes(f.meal)) return false;
    if (!dietOk(r, f.diet)) return false;
    const q = S.recipeQ.trim().toLowerCase();
    if (q && !q.split(/\s+/).every((t) => (r.name + " " + r.ing.join(" ")).toLowerCase().includes(t))) return false;
    return true;
  }
  function defaultMeal(r) {
    const m = r.meal || ["Dinner"];
    const h = new Date().getHours();
    const now = h < 10 ? "Breakfast" : h < 15 ? "Lunch" : h < 21 ? "Dinner" : "Snacks";
    const map = { Breakfast: "Breakfast", Lunch: "Lunch", Dinner: "Dinner", Snack: "Snacks", Appetizer: "Snacks" };
    return m.map((x) => map[x]).includes(now) ? now : map[m[0]] || "Dinner";
  }
  function viewRecipes() {
    let h = header("Recipes", false);
    const sel = (id, list, val) => '<select id="' + id + '" class="rsel">' + list.map((o) => '<option' + (o === val ? " selected" : "") + ">" + o + "</option>").join("") + "</select>";
    h += '<div class="rfilters"><label>Protein' + sel("rfPro", R_PRO, S.rf.pro) + '</label><label>Method' + sel("rfMeth", R_METH, S.rf.meth) + '</label><label>Meal' + sel("rfMeal", R_MEAL, S.rf.meal) + '</label>' +
      '<label>Dietary' + dietSelect("rfDiet") + '</label></div>';
    h += '<input id="rq" class="search" placeholder="Search 500 recipes or ingredients" value="' + esc(S.recipeQ) + '">';
    if (DIET_NOTE[S.rf.diet]) h += '<div class="dietnote">' + esc(DIET_NOTE[S.rf.diet]) + "</div>";
    const list = [];
    RECIPES.forEach((r, i) => { if (recipeMatches(r)) list.push(i); });
    h += '<div class="muted rcount">' + list.length + " recipe" + (list.length === 1 ? "" : "s") + (list.length ? " · tap + to log 1 serving" : "") + "</div>";
    if (!list.length) h += '<div class="card muted center">No recipes match. Try loosening a filter.</div>';
    list.slice(0, S.rShow).forEach((i) => {
      const r = RECIPES[i];
      const tags = r.m.map((m) => '<span class="tag ' + (m === "Blackstone" ? "dark" : "gray") + '">' + m + "</span>").join("") +
        (r.keto ? '<span class="tag keto">Keto</span>' : "") + (S.rf.diet !== "Any" && S.rf.diet !== "keto" && dietOk(r, S.rf.diet) ? '<span class="tag keto">' + esc(DIETS.find((x) => x[0] === S.rf.diet)[1].replace(/ \(.*/, "")) + "</span>" : "") + (r.vegan ? '<span class="tag green">Vegan</span>' : r.veg ? '<span class="tag green">Vegetarian</span>' : "");
      h += '<div class="card rcard"><div class="tap rbody" data-a="recipe" data-v="' + i + '"><div class="exn">' + esc(r.name) + '</div><div class="row sub"><span>' + r.cal + " cal · " + r.p + " g protein" + (r.nc != null ? " · " + r.nc + " g net carbs" : "") + "</span><span>" + esc(r.time) + '</span></div><div class="tags">' + tags + '</div></div><button class="rlog" data-a="quickRecipe" data-v="' + i + '" aria-label="Log 1 serving">+</button></div>';
    });
    if (list.length > S.rShow) h += '<button class="btn wide ghost" data-a="rMore">Show more (' + (list.length - S.rShow) + " left)</button>";
    return h;
  }


  // ---------- awards ----------
  function computeAwards() {
    const st = DB.settings.startDate, t = today(), goal = DB.settings.calGoal, pGoal = DB.settings.proteinGoal;
    const A = [];
    const mk = (cat, id, icon, name, desc, target, unit) => { const a = { cat, id, icon, name, desc, target, unit: unit || "", val: 0, date: null }; A.push(a); return a; };
    const tiers = (cat, base, icon, list, nameFn, descFn, unit) => list.map((n) => mk(cat, base + n, icon, nameFn(n), descFn(n), n, unit));
    const exS = tiers("Exercise streaks", "ex", "🔥", [7, 30, 60, 90, 180, 365], (n) => n + "-Day Workout Streak", (n) => "Exercise or log a rest day " + n + " days in a row (1 missed day per week is forgiven)", "days");
    const calS = tiers("Calorie streaks", "cal", "🎯", [7, 30, 60, 90, 180, 365], (n) => n + " Days On Target", (n) => "Stay at or under your calorie goal " + n + " days in a row", "days");
    const lbA = tiers("Weight loss", "lb", "⚖️", [5, 10, 15, 20, 25, 30, 40, 50], (n) => n + " lb Down", (n) => "Lose " + n + " lb from your first weigh-in", "lb");
    const u200 = mk("Weight loss", "u200", "🎉", "Onederland", "Weigh in under 200 lb", 1, "");
    const miA = tiers("Walking", "mi", "🚶", [10, 20, 50, 100, 250, 500], (n) => n + " Miles Walked", (n) => "Log " + n + " total walking miles", "mi");
    const woA = tiers("Workouts", "wo", "💪", [1, 10, 25, 50, 100, 250], (n) => n === 1 ? "First Workout" : n + " Workouts", (n) => "Complete " + n + " guided workout" + (n === 1 ? "" : "s"), "");
    const yoA = tiers("Workouts", "yo", "🧘", [5, 25, 50], (n) => n + " Yoga Sessions", (n) => "Complete " + n + " yoga sessions", "");
    const brA = tiers("Workouts", "burn", "⚡", [5000, 25000, 50000, 100000], (n) => (n / 1000) + "K Calories Burned", (n) => "Burn " + n.toLocaleString() + " exercise calories in total", "cal");
    const dryS = tiers("Healthy habits", "dry", "🚫", [7, 14, 30, 60, 90], (n) => n + " Days Alcohol-Free", (n) => n + " days in a row with no drinks", "days");
    const proA = tiers("Healthy habits", "pro", "🥩", [1, 10, 30, 100], (n) => n === 1 ? "Protein Goal Hit" : n + " Protein Goal Days", (n) => "Reach your " + pGoal + " g protein goal on " + n + " day" + (n === 1 ? "" : "s"), "days");
    const logS = tiers("Healthy habits", "log", "📝", [7, 30, 100], (n) => n + "-Day Logging Streak", (n) => "Log food " + n + " days in a row", "days");
    const monA = tiers("Healthy habits", "mon", "📅", [4, 12, 26, 52], (n) => n + " Monday Weigh-Ins", (n) => "Weigh in on " + n + " Mondays", "");
    const pwA = tiers("Healthy habits", "pw", "🏆", [1, 4, 12], (n) => n === 1 ? "Perfect Week" : n + " Perfect Weeks", (n) => "Mon-Sun weeks with every day exercised (or rest) and every day on calorie target: " + n, "");
    const waS = tiers("Hydration", "wa", "💧", [3, 7, 14, 30, 60, 90, 180, 365], (n) => n + "-Day Hydration Streak", (n) => "Hit your water goal " + n + " days in a row", "days");
    const waD = tiers("Hydration", "wad", "🥤", [1, 10, 50, 100], (n) => n === 1 ? "First Water Goal" : n + " Water Goal Days", (n) => "Hit your water goal on " + n + " day" + (n === 1 ? "" : "s"), "days");
    const gal = tiers("Hydration", "gal", "🌊", [10, 50, 100, 250], (n) => n + " Gallons", (n) => "Drink " + n + " gallons of water in total", "gal");
    const spS = tiers("Supplements", "sp", "💊", [3, 7, 14, 30, 60, 90, 180, 365], (n) => n + "-Day Vitamin Streak", (n) => "Take your supplements " + n + " days in a row", "days");
    const spD = tiers("Supplements", "spd", "✅", [30, 100, 250], (n) => n + " Vitamin Days", (n) => "Take your supplements on " + n + " days in total", "days");
    const stS = tiers("Steps", "st", "👟", [3, 7, 14, 30, 60, 90, 180, 365], (n) => n + "-Day Step Streak", (n) => "Hit your step goal " + n + " days in a row", "days");
    const stB = tiers("Steps", "stb", "🚀", [10000, 15000, 20000, 25000], (n) => fmtN(n) + "-Step Day", (n) => "Walk " + fmtN(n) + " steps in one day", "steps");
    const stT = tiers("Steps", "stt", "🗺️", [100000, 250000, 500000, 1000000, 2500000, 5000000], (n) => (n >= 1000000 ? n / 1000000 + " Million" : n / 1000 + "K") + " Steps", (n) => "Walk " + fmtN(n) + " steps in total", "steps");
    let stRun = 0, stBest = 0, stTot = 0;
    let waRun = 0, waDays = 0, oz = 0, spRun = 0, spDays = 0;
    const hit = (list, v, date) => list.forEach((a) => { a.val = Math.max(a.val, v); if (!a.date && v >= a.target) a.date = date; });
    let exRun = 0, missWeek = null, calRun = 0, dryRun = 0, logRun = 0, wo = 0, yo = 0, burnT = 0, miles = 0, pro = 0, mons = 0, pw = 0, wkPerfect = true;
    for (let x = st; x <= t; x = addDays(x, 1)) {
      const d = peekDay(x), isT = x === t, ws = weekStart(x);
      if (ws === x) wkPerfect = true;
      // exercise streak with 1 forgiven miss per Mon-Sun week
      const fi = !!d.fuckit;
      if (fi) {} else if (isActive(d) || d.rest) exRun++;
      else if (!isT) { if (missWeek !== ws) { missWeek = ws; exRun++; } else exRun = 0; }
      hit(exS, exRun, x);
      const logged = d.food && d.food.length;
      const onCal = logged && netCal(d, x) <= goal;
      if (fi) {} else if (onCal) calRun++; else if (!isT) calRun = 0;
      hit(calS, calRun, x);
      if (fi) {} else if (drinkCount(d) === 0 && (logged || isActive(d) || d.rest || (d.drinks && d.drinks.length === 0))) { if (!isT) dryRun++; } else if (drinkCount(d) > 0) dryRun = 0;
      hit(dryS, dryRun, x);
      if (fi) {} else if (logged) logRun++; else if (!isT) logRun = 0;
      hit(logS, logRun, x);
      if (d.workout && d.workout.done) { wo++; if (d.workout.type === "yoga") yo++; }
      hit(woA, wo, x); hit(yoA, yo, x);
      burnT += burned(d, x); hit(brA, Math.round(burnT), x);
      (d.walks || []).forEach((w) => (miles += w.miles || 0)); hit(miA, Math.round(miles * 10) / 10, x);
      if (logged && protein(d) >= pGoal) pro++; hit(proA, pro, x);
      if (!((isActive(d) || d.rest) && onCal)) wkPerfect = false;
      if ((parse(x).getDay() + 6) % 7 === 6 && !isT && wkPerfect && daysBetween(st, x) >= 6) pw++;
      hit(pwA, pw, x);
      const wo2 = waterOz(d); oz += wo2;
      if (wo2 >= waterGoal()) { waRun++; waDays++; } else if (!isT && !fi) waRun = 0;
      hit(waS, waRun, x); hit(waD, waDays, x); hit(gal, Math.round((oz / 128) * 10) / 10, x);
      if (d.supp) { spRun++; spDays++; } else if (!isT && !fi) spRun = 0;
      hit(spS, spRun, x); hit(spD, spDays, x);
      const sn = stepsOf(d); stTot += sn; stBest = Math.max(stBest, sn);
      if (sn >= stepGoal()) stRun++; else if (!isT && !fi) stRun = 0;
      hit(stS, stRun, x); hit(stB, stBest, x); hit(stT, stTot, x);
    }
    const ws = DB.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    if (ws.length) {
      const first = ws[0].lb;
      ws.forEach((w) => {
        hit(lbA, Math.round((first - w.lb) * 10) / 10, w.date);
        if (w.lb < 200) hit([u200], 1, w.date);
        if (parse(w.date).getDay() === 1) { mons++; hit(monA, mons, w.date); }
      });
    }
    return A;
  }
  function checkAwards(quiet) {
    let A; try { A = computeAwards(); } catch (e) { return; }
    const have = new Set(DB.awards);
    const fresh = A.filter((a) => a.date && !have.has(a.id));
    if (!fresh.length) return;
    fresh.forEach((a) => DB.awards.push(a.id));
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {}
    if (!quiet) setTimeout(() => toast(fresh.length === 1 ? "🏆 Award earned: " + fresh[0].name : "🏆 " + fresh.length + " new awards! See Tracker → Awards"), 300);
  }
  function viewAwards() {
    const A = computeAwards();
    const got = A.filter((a) => a.date).length;
    let h = '<div class="card award-hero"><div class="big">🏆 ' + got + " <small>of " + A.length + " awards earned</small></div>" + bar(got, A.length, "gold") + "</div>";
    const cats = [...new Set(A.map((a) => a.cat))];
    cats.forEach((c) => {
      const list = A.filter((a) => a.cat === c);
      h += "<h3>" + esc(c) + ' <small class="muted">' + list.filter((a) => a.date).length + "/" + list.length + "</small></h3><div class=\"awards\">";
      list.forEach((a) => {
        const pct = Math.min(100, (a.val / a.target) * 100);
        h += '<div class="award ' + (a.date ? "earned" : "locked") + '"><div class="aicon">' + a.icon + '</div><div class="aname">' + esc(a.name) + '</div><div class="adesc">' + esc(a.desc) + "</div>" +
          (a.date ? '<div class="adate">Earned ' + esc(fmtDate(a.date).replace(/^\w+, /, "")) + "</div>"
            : '<div class="bar"><div class="fill gold" style="width:' + pct + '%"></div></div><div class="aprog">' + (Math.max(0, a.val)).toLocaleString() + " / " + a.target.toLocaleString() + (a.unit ? " " + a.unit : "") + "</div>") + "</div>";
      });
      h += "</div>";
    });
    h += '<p class="muted center">Streaks count today once it is logged. Exercise streaks forgive one missed day per Monday-to-Sunday week.</p>';
    return h;
  }

  const CAL_MODES = [["exercise", "Exercise"], ["calories", "Calories"], ["drinks", "Alcohol"], ["water", "💧 Water"], ["steps", "👟 Steps"], ["supp", "💊 Vitamins"], ["awards", "🏆 Awards"]];
  function viewCalendar() {
    let h = header("Tracker", false);
    h += '<div class="seg seg6">' + CAL_MODES.map(([k, l]) => '<button class="' + (S.calMode === k ? "on" : "") + '" data-a="calMode" data-v="' + k + '">' + l + "</button>").join("") + "</div>";
    if (S.calMode === "awards") return h + viewAwards();
    h += '<div class="yearnav"><button data-a="year" data-v="-1">‹</button><b>' + S.calYear + '</b><button data-a="year" data-v="1">›</button></div>';
    const ce = colorCfg("exercise"), cc = colorCfg("calories"), cd = colorCfg("drinks"), cw = colorCfg("water"), cs = colorCfg("steps");
    const exU = ce.by === "min" ? " min" : " cal";
    const pctTxt = (p, goal, unit) => (p === 100 ? "Goal met (" + goal + unit + ")" : p + "% of goal (" + Math.round((goalNum(goal) * p) / 100).toLocaleString() + unit + ")");
    const goalNum = (g) => +String(g).replace(/,/g, "");
    const legend = {
      exercise: ce.by === "done" ? [["green", "Exercised"], ["blue", "Rest day"], ["red", "Missed"], ["none", "Before start / future"]]
        : [["green", ce.g + exU + " or more"], ["yellow", ce.y + "-" + (ce.g - 1) + exU], ["red", "Under " + ce.y + exU], ["blue", "Rest day"]],
      calories: [["green", cc.g === 0 ? "At or under " + DB.settings.calGoal : cc.g > 0 ? "Up to " + cc.g + " over" : "At least " + -cc.g + " under"], ["yellow", "Up to " + cc.y + " over"], ["red", "More than " + cc.y + " over"], ["gray", "Nothing logged"]],
      drinks: [["green", cd.g === 0 ? "0 drinks" : "Up to " + cd.g + (cd.g === 1 ? " drink" : " drinks")], ["yellow", cd.y === cd.g + 1 ? cd.y + " drinks" : (cd.g + 1) + "-" + cd.y + " drinks"], ["red", (cd.y + 1) + "+ drinks"]],
      water: [["green", pctTxt(cw.g, waterGoal(), " oz")], ["yellow", cw.y + "% or more"], ["red", "Under " + cw.y + "%"], ["gray", "None logged"]],
      supp: [["green", "Taken"], ["red", "Missed"]],
      steps: [["green", pctTxt(cs.g, fmtN(stepGoal()), "")], ["yellow", cs.y + "% or more"], ["red", "Under " + cs.y + "%"], ["gray", "None logged"]],
    }[S.calMode];
    legend.push(["purple", FI_NAME]);
    h += '<div class="legend">' + legend.map(([c, l]) => '<span><i class="c-' + c + '"></i>' + esc(l) + "</span>").join("") + "</div>";
    if (COLOR_DEF[S.calMode]) h += '<button class="btn ghost colorsbtn" data-a="colors">🎨 Change what counts as green, yellow and red</button>';
    h += '<div class="months">';
    const t = today(), st = DB.settings.startDate;
    S.habitStart = Object.keys(DB.days).filter((k) => (S.calMode === "water" ? waterOz(DB.days[k]) > 0 : S.calMode === "steps" ? stepsOf(DB.days[k]) > 0 : DB.days[k].supp)).sort()[0] || t;
    let counts = { green: 0, yellow: 0, red: 0, blue: 0, gray: 0, purple: 0 };
    const nowD = parse(t), stD = parse(st);
    let lastM = S.calYear < nowD.getFullYear() ? 11 : S.calYear === nowD.getFullYear() ? nowD.getMonth() : -1;
    let firstM = S.calYear > stD.getFullYear() ? 0 : S.calYear === stD.getFullYear() ? stD.getMonth() : 12;
    if (lastM < firstM) h += '<p class="muted center">' + (S.calYear > nowD.getFullYear() ? "This year hasn't started yet." : "No tracking in " + S.calYear + ". Tracking started " + esc(fmtDate(st)) + ".") + "</p>";
    for (let m = lastM; m >= firstM; m--) {
      const first = new Date(S.calYear, m, 1);
      const nd = new Date(S.calYear, m + 1, 0).getDate();
      const off = first.getDay();
      h += '<div class="month"><div class="mname">' + ["January","February","March","April","May","June","July","August","September","October","November","December"][m] + " " + S.calYear + '</div><div class="dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="grid">';
      const cells = [];
      for (let i = 0; i < off; i++) cells.push("<span></span>");
      for (let dd = 1; dd <= nd; dd++) {
        const ds = iso(new Date(S.calYear, m, dd));
        const c = dayColor(ds, t, st);
        if (counts[c] !== undefined) counts[c]++;
        cells.push('<span class="d c-' + c + (ds === t ? " today" : "") + '" data-a="openDay" data-v="' + ds + '">' + dd + "</span>");
      }
      while (cells.length % 7) cells.push("<span></span>");
      // newest week on top: reverse the week rows, keep Sun-Sat columns
      for (let w = cells.length / 7 - 1; w >= 0; w--) h += cells.slice(w * 7, w * 7 + 7).join("");
      h += "</div></div>";
    }
    h += "</div>";
    h += '<div class="card"><div class="stats">' +
      (S.calMode === "exercise" ? stat(counts.green, colorCfg("exercise").by === "done" ? "exercise days" : "green days") + (colorCfg("exercise").by === "done" ? "" : stat(counts.yellow, "yellow days")) + stat(counts.blue, "rest days") + stat(counts.red, "missed")
        : S.calMode === "steps" ? stat(counts.green, "goal met") + stat(counts.yellow, "half or more") + stat(counts.red + counts.gray, "under half")
        : S.calMode === "water" ? stat(counts.green, "goal met") + stat(counts.yellow, "half or more") + stat(counts.red + counts.gray, "under half")
        : S.calMode === "supp" ? stat(counts.green, "days taken") + stat(counts.red, "days missed") + stat(counts.green + counts.red ? Math.round((counts.green / (counts.green + counts.red)) * 100) + "%" : "-", "consistency")
        : stat(counts.green, "green") + stat(counts.yellow, "yellow") + stat(counts.red, "red")) + "</div></div>";
    h += '<p class="muted center">Tap any day to open and edit it. Swipe left or right to switch calendars.</p>';
    return h;
  }
  const stat = (n, l) => "<div><b>" + n + "</b><span>" + l + "</span></div>";

  function dayColor(ds, t, st) {
    if (ds < st || ds > t) return "none";
    const d = peekDay(ds);
    if (d.fuckit) return "purple";
    if (S.calMode === "exercise") {
      const c = colorCfg("exercise");
      if (c.by === "done") {
        if (isActive(d)) return "green";
        if (d.rest) return "blue";
        return ds === t ? "pending" : "red";
      }
      const v = c.by === "min" ? exMinutes(ds) : burned(d, ds);
      if (v >= c.g) return "green";
      if (d.rest) return "blue";
      if (v >= c.y && v > 0) return "yellow";
      return ds === t ? "pending" : "red";
    }
    if (S.calMode === "calories") {
      if (!(d.food && d.food.length) && !(d.drinks && d.drinks.length)) return ds === t ? "pending" : "gray";
      return calClass(netCal(d, ds));
    }
    if ((S.calMode === "water" || S.calMode === "supp" || S.calMode === "steps") && (!S.habitStart || ds < S.habitStart)) return "none";
    if (S.calMode === "steps") { const n = stepsOf(d), c = colorCfg("steps"); if (!n) return ds === t ? "pending" : "gray"; return n >= (stepGoal() * c.g) / 100 ? "green" : n >= (stepGoal() * c.y) / 100 ? "yellow" : ds === t ? "pending" : "red"; }
    if (S.calMode === "water") { const w = waterOz(d), c = colorCfg("water"); if (!w) return ds === t ? "pending" : "gray"; return w >= (waterGoal() * c.g) / 100 ? "green" : w >= (waterGoal() * c.y) / 100 ? "yellow" : ds === t ? "pending" : "red"; }
    if (S.calMode === "supp") return d.supp ? "green" : ds === t ? "pending" : "red";
    const n = drinkCount(d), c = colorCfg("drinks");
    return n <= c.g ? "green" : n <= c.y ? "yellow" : "red";
  }

  function viewMore() {
    const s = DB.settings;
    let h = header("Settings and Backup", false);
    h += '<div class="card"><h2>Goals</h2>' +
      '<label class="field">Daily calorie goal<input type="number" inputmode="numeric" id="sCal" value="' + s.calGoal + '"></label>' +
      '<p class="muted">Base goal for 6\'1", 215 lb, age 44 on a non-exercise day: about 2,300 burned minus a 500 calorie deficit = 1,800. Logged walks and workouts are added on top each day, so exercise is never counted twice. Lower the goal by 50-75 for about every 10 lb lost, and stay above 1,700.</p>' +
      '<label class="field">Daily protein goal (g)<input type="number" inputmode="numeric" id="sPro" value="' + s.proteinGoal + '"></label>' +
      '<label class="field">Daily water goal (oz)<input type="number" inputmode="numeric" id="sWater" value="' + (s.waterGoal || 64) + '"></label>' +
      '<label class="field">Daily step goal<input type="number" inputmode="numeric" id="sSteps" value="' + stepGoal() + '"></label>' +
      '<p class="muted">64 oz (8 cups) is a common baseline. Many active adults aim for about half their body weight in ounces, more on workout days and in hot weather.</p>' +
      '<label class="field">Exercise calories added back to your budget (100% recommended; estimates already exclude resting burn)<select id="sEx">' + [100, 75, 50, 0].map((p) => '<option value="' + p + '"' + (exPct() === p ? " selected" : "") + ">" + p + "%</option>").join("") + "</select></label>" +
      '<label class="switch"><input type="checkbox" id="sAlc" ' + (s.alcoholCounts ? "checked" : "") + '> <span>Alcohol calories count toward the daily total</span></label>' +
      '<label class="switch"><input type="checkbox" id="sScreen" ' + (s.keepScreenOn !== false ? "checked" : "") + '> <span>Keep screen on while the app is open</span></label>' +
      '<label class="field">Tracking start date<input type="date" id="sStart" value="' + s.startDate + '"></label>' +
      '<button class="btn" data-a="saveSettings">Save settings</button></div>';
    const k = aiKey();
    h += '<div class="card"><h2>AI food estimates</h2><p class="muted">Describe any food and get calories and protein from Google Gemini\'s free tier. Needs internet and a free API key from aistudio.google.com (no credit card). The key stays on this phone and is never included in backups. Google may use free-tier requests to improve its products.</p>' +
      '<label class="field">Gemini API key<input id="sKey" type="password" autocomplete="off" placeholder="AIza..." value="' + esc(k) + '"></label>' +
      '<div class="row gap"><button class="btn" data-a="saveAIKey">Save key</button><button class="btn ghost" data-a="testAIKey">Test</button></div><p class="muted" id="keyStatus">' + (k ? "A key is saved." : "No key saved.") + "</p></div>";
    h += remindSettings();
    h += widgetSettings();
    h += '<div class="card"><h2>Backup and transfer</h2><p class="muted">Your data is stored on this phone and survives closing the app and rebooting. Back up every couple of weeks, and before switching phones. On a new phone, install the app and tap Restore.</p>' +
      '<p>Last backup: <b>' + (s.lastBackup ? esc(fmtDate(s.lastBackup.slice(0, 10))) : "never") + "</b></p>" +
      '<button class="btn wide" data-a="backup">⬇ Back up now (save file)</button>' +
      (navigator.canShare ? '<button class="btn wide ghost" data-a="shareBackup">Share backup to Google Drive / email</button>' : "") +
      '<button class="btn wide ghost" data-a="restore">⬆ Restore from backup file</button><input type="file" id="fileIn" accept=".json,application/json" hidden></div>';
    h += '<div class="card"><h2>Weigh-ins</h2>' + (DB.weights.length ? DB.weights.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((w) => '<div class="li"><div>' + esc(fmtDate(w.date)) + '</div><div class="r"><b>' + w.lb + ' lb</b><button class="x" data-a="delWeight" data-v="' + w.date + '">✕</button></div></div>').join("") : '<p class="muted">None yet. Log them on the Today screen.</p>') + "</div>";
    h += '<div class="card"><h2>My saved foods</h2>' + (DB.customFoods.length ? DB.customFoods.map((f, i) => '<div class="li"><div>' + esc(f.name) + '<div class="muted">' + esc(f.serving) + " · " + f.cal + ' cal</div></div><button class="x" data-a="delCustom" data-v="' + i + '">✕</button></div>').join("") : '<p class="muted">Custom foods you save show up here.</p>') + "</div>";
    h += '<div class="card"><h2>Danger zone</h2><button class="btn wide red" data-a="wipe">Erase all data on this phone</button></div>';
    h += '<p class="muted center">Fit Journey v1.0 · Calorie values are estimates.</p>';
    return h;
  }

  // ---------- modals ----------
  function openModal(html) {
    $("#modal").innerHTML = '<div class="sheet"><button class="close" data-a="closeModal">✕</button>' + html + "</div>";
    $("#modal").classList.add("show");
  }
  function closeModal() { $("#modal").classList.remove("show"); $("#modal").innerHTML = ""; }

  let MCTX = {};
  function foodModal(meal) {
    MCTX = { kind: "food", meal, sel: null, qty: 1 };
    openModal('<h2>Add to ' + esc(meal) + '</h2><input id="fq" class="search" placeholder="Search ' + FOODS.length + ' foods" autocomplete="off">' +
      '<label class="plabel">Restaurant<select id="chainSel" class="psel">' + CHAINS.map((c) => '<option value="' + esc(c) + '">' + (c === "All" ? "All foods" : c === "Mine" ? "My saved foods" : esc(c)) + "</option>").join("") + "</select></label>" +
      '<div id="fres" class="results"></div>' +
      '<details class="custom" id="aiBox"><summary>✨ Not listed? Describe it and let AI estimate</summary>' +
      '<textarea id="aiQ" rows="2" placeholder="e.g. 2 slices of homemade lasagna, Kwik Trip Glazer, bowl of beef stew"></textarea>' +
      '<button class="btn wide" data-a="aiLookup">Estimate calories</button><div id="aiRes"></div></details>' +
      '<details class="custom"><summary>Enter calories yourself</summary>' +
      '<label class="field">Name<input id="cName"></label><label class="field">Serving<input id="cServ" placeholder="e.g. 1 cup"></label>' +
      '<div class="row gap"><label class="field">Calories<input id="cCal" type="number" inputmode="numeric"></label><label class="field">Protein g<input id="cPro" type="number" inputmode="numeric"></label></div>' +
      '<label class="switch"><input type="checkbox" id="cSave" checked> <span>Save to My foods for next time</span></label><button class="btn wide" data-a="addCustomFood">Add</button></details>');
    renderFoodResults("");
  }
  function allFoods() { return DB.customFoods.map((f) => [f.name, f.serving, f.cal, f.p || 0, true]).concat(FOODS); }
  function recentFoods() {
    const seen = new Map();
    const dates = Object.keys(DB.days).sort().reverse().slice(0, 30);
    for (const dt of dates) for (const f of (DB.days[dt].food || [])) {
      if (!seen.has(f.name) && f.base) seen.set(f.name, f.base);
      if (seen.size >= 8) break;
    }
    return [...seen.values()];
  }
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, "");
  const CHAINS = ["All", "Mine", "Arby's", "Buffalo Wild Wings", "Burger King", "Chick-fil-A", "Chipotle", "Culver's", "Dairy Queen", "Domino's", "Dunkin'", "Five Guys", "Jimmy John's", "KFC", "Kwik Trip", "McDonald's", "Panda Express", "Panera", "Pizza Hut", "Popeyes", "Raising Cane's", "Starbucks", "Subway", "Taco Bell", "Wendy's"];
  // ---------- AI food estimate ----------
  const AI_KEY = "fj_gemini_key";
  // Cheapest/most generous free-tier models first; Google's live model list is merged in when available.
  const AI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.7-flash", "gemini-3.8-flash"];
  const aiKey = () => { try { return (localStorage.getItem(AI_KEY) || "").trim(); } catch (e) { return ""; } };
  let liveModels = null;
  async function listModels() {
    if (liveModels) return liveModels;
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": aiKey() } });
      const body = await res.json();
      liveModels = (body.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map((m) => m.name.replace("models/", ""))
        .filter((n) => /flash/.test(n) && !/tts|live|audio|image|transcribe|embed|preview|exp/.test(n));
      liveModels.sort((x, y) => (/lite/.test(y) ? 1 : 0) - (/lite/.test(x) ? 1 : 0));
    } catch (e) { liveModels = []; }
    return liveModels;
  }
  let lastAIModel = "";
  async function callClaude(prompt, extraParts, sys) { // calls Google Gemini (free tier)
    let saved = null; try { saved = localStorage.getItem("fj_gemini_model"); } catch (e) {}
    const live = await listModels();
    const order = [];
    [saved].concat(AI_MODELS.filter((m) => !live.length || live.includes(m)), live).forEach((m) => { if (m && !order.includes(m)) order.push(m); });
    const errs = [];
    let quotaHit = false;
    for (const model of order.slice(0, 8)) {
      let res, body;
      try {
        res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": aiKey() },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys || AI_SYSTEM }] },
            contents: [{ role: "user", parts: (extraParts || []).concat([{ text: prompt }]) }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2, maxOutputTokens: 4096 },
          }),
        });
        body = await res.json().catch(() => ({}));
      } catch (e) { throw new Error("Could not reach Google (" + e.message + "). Check your internet connection."); }
      if (res.ok) {
        const parts = (((body.candidates || [])[0] || {}).content || {}).parts || [];
        const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
        if (!text) { errs.push(model + ": empty reply (" + (((body.candidates || [])[0] || {}).finishReason || "no text") + ")"); continue; }
        try { localStorage.setItem("fj_gemini_model", model); } catch (e) {}
        lastAIModel = model;
        return text;
      }
      const msg = (body.error && body.error.message) || ("HTTP " + res.status);
      if (/api key not valid|api_key_invalid|invalid api key/i.test(msg) || res.status === 401) throw new Error("Google says the API key is not valid. Copy it again from aistudio.google.com and paste it in Settings.");
      if (res.status === 429) quotaHit = true;
      errs.push(model + ": " + msg.split("\n")[0].slice(0, 160));
      try { if (saved === model) localStorage.removeItem("fj_gemini_model"); } catch (e) {}
    }
    const detail = errs.slice(0, 3).join(" | ");
    if (quotaHit && errs.every((e) => /quota|exhaust|rate|limit/i.test(e))) throw new Error("Google's free limit is used up for now. Try again in a minute (daily limits reset overnight). Details: " + detail);
    throw new Error("Gemini did not answer. Details: " + detail);
  }
  const AI_SYSTEM = "You estimate nutrition for a calorie-tracking app used by an adult in Wisconsin, USA. " +
    "Given a food description, return ONLY a JSON object, no prose, in this exact shape: " +
    '{"items":[{"name":"short food name","serving":"portion as described, e.g. 1 slice","calories":0,"protein_g":0}],"confidence":"high|medium|low","note":"one short sentence"}. ' +
    "If the description names several foods, return one item per food. Use the quantity the person describes; if none is given, use a typical single serving and say so in serving. " +
    "When a restaurant or brand is named, use its published nutrition if you know it. Round calories to the nearest 5 and protein to whole grams. Never return an empty items list for a real food.";
  async function aiLookup() {
    const q = ($("#aiQ").value || "").trim();
    const out = $("#aiRes");
    if (!q) { out.innerHTML = '<p class="muted">Type a description first.</p>'; return; }
    if (!navigator.onLine) { out.innerHTML = '<p class="bad">You are offline. AI estimates need an internet connection.</p>'; return; }
    if (!aiKey()) { out.innerHTML = '<p class="muted">Add your free Gemini API key first: tap ✕, then ⚙ Settings → AI food estimates.</p>'; return; }
    out.innerHTML = '<p class="muted">Estimating…</p>';
    try {
      const txt = await callClaude("Food eaten: " + q);
      const m = txt.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Could not read the estimate. Try rewording.");
      const j = JSON.parse(m[0]);
      const items = (j.items || []).filter((i) => i && i.name && isFinite(i.calories));
      if (!items.length) throw new Error("No estimate returned. Try adding more detail.");
      MCTX.aiList = items.map((i) => [String(i.name).slice(0, 80), String(i.serving || "1 serving").slice(0, 40), Math.max(0, Math.round(+i.calories)), Math.max(0, Math.round(+i.protein_g || 0))]);
      const total = MCTX.aiList.reduce((a, f) => a + f[2], 0);
      out.innerHTML = '<div class="muted">AI estimate' + (j.confidence ? " · " + esc(j.confidence) + " confidence" : "") + (MCTX.aiList.length > 1 ? " · " + total + " cal total" : "") + "</div>" +
        MCTX.aiList.map((f, i) => '<div class="res" data-a="pickAI" data-v="' + i + '"><div>' + esc(f[0]) + ' <span class="tag gray">AI</span><div class="muted">' + esc(f[1]) + " · " + f[3] + ' g protein</div></div><b>' + f[2] + "</b></div>").join("") +
        (j.note ? '<p class="muted">' + esc(j.note) + "</p>" : "") +
        (MCTX.aiList.length > 1 ? '<button class="btn wide green" data-a="addAllAI">Add all ' + MCTX.aiList.length + " items (" + total + " cal)</button>" : "") +
        '<p class="muted">Tap an item to adjust the amount before adding. Estimates can be off by 10-25%.</p>';
    } catch (e) {
      out.innerHTML = '<p class="bad">' + esc(e.message || "Something went wrong.") + "</p>";
    }
  }
  async function testAIKey() {
    const k = $("#sKey").value.trim();
    if (k) try { localStorage.setItem(AI_KEY, k); } catch (e) {}
    const out = $("#keyStatus"); out.textContent = "Testing…";
    liveModels = null;
    try { const t = await callClaude("Food eaten: 1 large egg"); out.textContent = (/\{/.test(t) ? "✓ Key works" : "Key works, but the reply looked odd.") + " (model: " + lastAIModel + ")"; }
    catch (e) { out.textContent = "✕ " + e.message; }
  }

  // ---------- photo food estimate ----------
  function photoModal(meal) {
    MCTX = { kind: "photo", meal };
    openModal('<h2>📷 Photo for ' + esc(meal) + '</h2>' +
      (aiKey() ? "" : '<p class="bad">Add your free Gemini API key first in ⚙ Settings → AI food estimates.</p>') +
      '<label class="btn wide green photobtn">Take or choose a photo<input type="file" id="photoIn" accept="image/*" capture="environment" hidden></label>' +
      '<textarea id="photoNote" rows="2" placeholder="Optional details: portion size, sauces, what is hidden (e.g. 8 oz steak, ranch on side)"></textarea>' +
      '<div id="photoRes"></div>');
  }
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const max = 1024, sc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that photo.")); };
      img.src = url;
    });
  }
  async function photoEstimate(file) {
    const out = $("#photoRes");
    if (!aiKey()) { out.innerHTML = '<p class="bad">Add your free Gemini API key first in ⚙ Settings → AI food estimates.</p>'; return; }
    if (!navigator.onLine) { out.innerHTML = '<p class="bad">You are offline. Photo estimates need an internet connection.</p>'; return; }
    out.innerHTML = '<p class="muted">Looking at your food…</p>';
    try {
      const dataUrl = await shrinkImage(file);
      MCTX.photo = dataUrl;
      out.innerHTML = '<img class="photoprev" src="' + dataUrl + '"><p class="muted">Estimating calories…</p>';
      const note = ($("#photoNote").value || "").trim();
      const txt = await callClaude("Estimate the food in this photo. Identify each separate food and estimate its portion from the plate, utensils and packaging. " + (note ? "Details from the person: " + note : ""),
        [{ inline_data: { mime_type: "image/jpeg", data: dataUrl.split(",")[1] } }]);
      const m = txt.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Could not read the estimate. Try another photo.");
      const j = JSON.parse(m[0]);
      const items = (j.items || []).filter((i) => i && i.name && isFinite(i.calories));
      if (!items.length) throw new Error("No food recognized. Try a clearer, closer photo.");
      MCTX.aiList = items.map((i) => [String(i.name).slice(0, 80), String(i.serving || "1 serving").slice(0, 40), Math.max(0, Math.round(+i.calories)), Math.max(0, Math.round(+i.protein_g || 0))]);
      renderPhotoResult(j);
    } catch (e) {
      out.innerHTML = (MCTX.photo ? '<img class="photoprev" src="' + MCTX.photo + '">' : "") + '<p class="bad">' + esc(e.message || "Something went wrong.") + "</p>";
    }
  }
  function renderPhotoResult(j) {
    const list = MCTX.aiList;
    const cal = list.reduce((a, f) => a + f[2], 0), pro = list.reduce((a, f) => a + f[3], 0);
    $("#photoRes").innerHTML = '<img class="photoprev" src="' + MCTX.photo + '">' +
      '<div class="row"><div class="big">' + cal + ' <small>cal</small></div><div class="ok">' + pro + " g protein</div></div>" +
      list.map((f, i) => '<div class="li"><div><div>' + esc(f[0]) + '</div><div class="muted">' + esc(f[1]) + " · " + f[3] + ' g protein</div></div><div class="r"><b>' + f[2] + '</b><button class="x" data-a="photoDrop" data-v="' + i + '" aria-label="Remove">✕</button></div></div>').join("") +
      (j && j.note ? '<p class="muted">' + esc(j.note) + "</p>" : "") +
      '<button class="btn wide green" data-a="photoConfirm">✓ Add to ' + esc(MCTX.meal) + " (" + cal + " cal)</button>" +
      '<p class="muted center">AI estimate from a photo, can be off by 20-30%. Tap ✕ to drop anything it got wrong.</p>';
  }

  function renderFoodResults(q) {
    q = norm(q.trim());
    const ch = MCTX.chain || "All";
    let pool = allFoods();
    if (ch === "Mine") pool = pool.filter((f) => f[4]);
    else if (ch !== "All") pool = pool.filter((f) => f[0].startsWith(ch + ":"));
    let list;
    if (!q && ch === "All") {
      const rec = recentFoods();
      list = rec.length ? rec : pool.slice(0, 12);
    } else {
      const toks = q.split(/\s+/).filter(Boolean);
      list = pool.filter((f) => { const n = norm(f[0] + " " + f[1]); return toks.every((t) => n.includes(t)); });
      if (!toks.length) list.sort((a, b) => a[0].localeCompare(b[0]));
      if (toks.length) list.sort((a, b) => (norm(a[0]).startsWith(toks[0]) ? 0 : 1) - (norm(b[0]).startsWith(toks[0]) ? 0 : 1));
      list = list.slice(0, ch === "All" ? 80 : 200);
    }
    const aiQ = $("#aiQ"); if (aiQ && q) aiQ.value = $("#fq").value;
    if (q && !list.length) { const box = $("#aiBox"); if (box) box.open = true; }
    $("#fres").innerHTML = (!q && ch === "All" && recentFoods().length ? '<div class="muted">Recent</div>' : "") +
      (list.length ? list.map((f, i) => '<div class="res" data-a="pickFood" data-v="' + i + '"><div>' + esc(f[0]) + (f[4] ? ' <span class="tag gray">mine</span>' : "") + '<div class="muted">' + esc(f[1]) + '</div></div><b>' + f[2] + "</b></div>").join("") : '<p class="muted">No match in the built-in list. Use the AI estimate below.</p>');
    MCTX.list = list;
  }
  function qtyPanel(name, serving, cal, p, action) {
    return '<div class="qty"><div class="exn">' + esc(name) + '</div><div class="muted">' + esc(serving) + " · " + cal + " cal" + (p ? " · " + p + " g protein" : "") + " each</div>" +
      '<div class="stepper"><button data-a="qty" data-v="-0.5">−</button><span id="qv">' + fmtQty(MCTX.qty) + '</span><button data-a="qty" data-v="0.5">+</button></div>' +
      '<div class="center big" id="qcal">' + Math.round(cal * MCTX.qty) + ' cal</div><button class="btn wide green" data-a="' + action + '">Add</button></div>';
  }
  function drinkModal() {
    MCTX = { kind: "drink", sel: null, qty: 1 };
    const list = DB.customDrinks.map((d) => [d.name, d.serving, d.cal, true]).concat(DRINKS);
    MCTX.list = list;
    openModal('<h2>Add alcohol</h2><input id="dq" class="search" placeholder="Search drinks" autocomplete="off"><div id="dres" class="results">' + drinkRows(list) + '</div>' +
      '<details class="custom"><summary>Not listed? Add a custom drink</summary><label class="field">Name<input id="dName"></label><label class="field">Serving<input id="dServ" placeholder="e.g. 12 oz"></label><label class="field">Calories per drink<input id="dCal" type="number" inputmode="numeric"></label><button class="btn wide" data-a="addCustomDrink">Save drink</button></details>');
  }
  function drinkRows(list) {
    return list.map((f, i) => '<div class="res" data-a="pickDrink" data-v="' + i + '"><div>' + esc(f[0]) + '<div class="muted">' + esc(f[1]) + '</div></div><b>' + f[2] + "</b></div>").join("");
  }

  // ---------- meal plan ----------
  const mins = (r) => { const m = String(r.time).match(/(\d+)\s*(min|hr)/); if (!m) return 99; return m[2] === "hr" ? +m[1] * 60 : +m[1]; };
  const isSimple = (r) => mins(r) <= 30 && r.ing.length <= 7;
  const SHAKE = { name: "Protein shake (1 scoop protein powder + water or milk)", cal: 130, p: 25, shake: true };
  function planCands(slot) {
    const want = { Breakfast: ["Breakfast"], Lunch: ["Lunch"], Dinner: ["Dinner"], Snacks: ["Snack", "Appetizer"] }[slot];
    const out = [];
    RECIPES.forEach((r, i) => { if ((r.meal || []).some((m) => want.includes(m)) && isSimple(r) && dietOk(r, S.rf.diet) && r.cal > 0) out.push(i); });
    return out;
  }
  function buildMealPlan() {
    const d = peekDay(S.date), goal = DB.settings.calGoal, pGoal = DB.settings.proteinGoal;
    const loggedCal = totalCal(d), loggedP = protein(d);
    const loggedMeals = new Set((d.food || []).map((f) => f.meal));
    const rest = loggedCal > 0;
    let slots = MEALS.filter((m) => !loggedMeals.has(m));
    if (!slots.length) slots = ["Snacks"];
    const tCal = Math.max(0, goal - loggedCal), tP = Math.max(0, pGoal - loggedP);
    const cands = {}; slots.forEach((s) => (cands[s] = planCands(s)));
    const R = rng(S.date + "|plan|" + S.planShuffle + "|" + S.rf.diet + "|" + slots.join(","));
    const shakeOk = S.rf.diet !== "dairy" || true;
    let best = null;
    for (let t = 0; t < 2500; t++) {
      const used = new Set(), items = [];
      let cal = 0, p = 0, pen = 0, ok = true;
      for (const s of slots) {
        const c = cands[s].filter((i) => !used.has(i));
        if (!c.length) { ok = false; break; }
        const i = c[Math.floor(R() * c.length)]; used.add(i);
        const r = RECIPES[i];
        const q = s === "Snacks" ? [1, 1, 2][Math.floor(R() * 3)] : [1, 1, 1, 1.5, 2][Math.floor(R() * 5)];
        if (q !== 1) pen += 25;
        items.push({ meal: s, i, q, cal: Math.round(r.cal * q), p: Math.round(r.p * q) });
        cal += r.cal * q; p += r.p * q;
      }
      if (!ok) continue;
      if (shakeOk && R() < 0.5) { items.push({ meal: "Snacks", shake: true, q: 1, cal: SHAKE.cal, p: SHAKE.p }); cal += SHAKE.cal; p += SHAKE.p; pen += 15; }
      const score = Math.abs(cal - tCal) + Math.max(0, tP - p) * 12 + Math.max(0, cal - tCal - 50) * 2 + pen;
      if (!best || score < best.score) best = { items, cal: Math.round(cal), p: Math.round(p), score };
    }
    return { best, tCal, tP, rest, slots };
  }
  function planModal() {
    S.backTo = "mealPlan";
    const { best, tCal, tP, rest } = buildMealPlan();
    let h = "<h2>📋 Meal plan</h2>" + '<div class="muted">' + (rest ? "For the rest of " + esc(fmtDate(S.date)) + ", using what is left of your goals: " : "A simple day built to your goals: ") + "<b>" + tCal.toLocaleString() + " cal · " + tP + " g protein</b>. Every recipe takes 30 minutes or less.</div>" +
      '<label class="plabel">Dietary' + dietSelect("planDiet") + "</label>";
    if (!best || tCal < 150) {
      h += '<div class="card muted center">' + (tCal < 150 ? "You have reached today's calorie goal. Nice work!" : "No simple recipes match that dietary choice for every meal. Try another option.") + "</div>";
    } else {
      MCTX = { kind: "plan", plan: best };
      best.items.forEach((it, k) => {
        const r = it.shake ? SHAKE : RECIPES[it.i];
        h += '<div class="planitem meal-' + it.meal.toLowerCase() + '"><div class="pm">' + it.meal + "</div>" +
          '<div class="pbody' + (it.shake ? "" : ' tap" data-a="planRecipe" data-v="' + it.i) + '"><div class="exn">' + esc(r.name) + "</div>" +
          '<div class="muted">' + (it.q !== 1 ? fmtQty(it.q) + " servings · " : "") + it.cal + " cal · " + it.p + " g protein" + (it.shake ? "" : " · " + esc(r.time)) + "</div>" +
          (it.shake ? '<div class="muted">Fills the protein gap. Any whey or plant protein works.</div>' : '<div class="muted small">Tap for recipe</div>') + "</div>" +
          '<button class="rlog" data-a="planLog" data-v="' + k + '" aria-label="Log">+</button></div>';
      });
      const pc = Math.round(best.p), short = tP - pc;
      h += '<div class="plantotal"><b>' + best.cal.toLocaleString() + " cal · " + pc + " g protein</b>" + (short > 10 ? '<div class="muted">About ' + short + " g short of your protein goal. Add a second shake or a cup of Greek yogurt to close it.</div>" : '<div class="ok">Hits your goals</div>') + "</div>" +
        '<div class="row gap"><button class="btn ghost" data-a="planNew">🔀 New plan</button><button class="btn green" data-a="planLogAll">Log whole plan</button></div>' +
        '<p class="muted small">Plans use one serving of each recipe unless more is needed. Leftovers keep for 3-4 days in the fridge.</p>';
    }
    openModal(h);
  }
  function logPlanItem(it) {
    const dd = day(S.date); dd.food = dd.food || [];
    const r = it.shake ? SHAKE : RECIPES[it.i];
    dd.food.push({ id: uid(), meal: it.meal, name: r.name, serving: "1 serving", qty: it.q, cal: Math.round(r.cal * it.q), p: Math.round(r.p * it.q), base: [r.name, "1 serving", r.cal, r.p] });
  }

  // ---------- what can I make? ----------
  const STAPLE = /\b(oil|salt|pepper|garlic|seasoning|spice|paprika|cumin|oregano|thyme|basil|cinnamon|chili powder|powder|flakes|water|vinegar|lime|lemon|herb|parsley|cilantro|dill|rosemary|bay leaf|ginger|mustard|honey|sriracha|hot sauce)\b/;
  const SYN = { hamburger: "ground beef", burger: "ground beef", chix: "chicken", prawn: "shrimp", spud: "potato", potatoe: "potato", noodle: "pasta", spaghetti: "pasta", egg: "egg", yoghurt: "yogurt", peppers: "pepper", "bell pepper": "pepper", tomatoe: "tomato", scallion: "green onion", beans: "bean" };
  function pantryTerms(q) {
    return q.toLowerCase().split(/,|\band\b|\n|;|\//).map((x) => x.trim().replace(/[^a-z ]/g, "")).filter((x) => x.length > 1).map((x) => {
      x = SYN[x] || x;
      if (/ies$/.test(x)) x = x.replace(/ies$/, "y"); else if (/oes$/.test(x)) x = x.replace(/es$/, ""); else if (/[^s]s$/.test(x)) x = x.slice(0, -1);
      return SYN[x] || x;
    });
  }
  function pantryMatches(q) {
    const terms = pantryTerms(q); if (!terms.length) return { terms, list: [] };
    const list = [];
    RECIPES.forEach((r, i) => {
      if (!dietOk(r, S.rf.diet)) return;
      const text = (r.name + " | " + r.ing.join(" | ")).toLowerCase();
      const hit = terms.filter((t) => text.includes(t));
      if (!hit.length) return;
      const need = r.ing.filter((line) => { const l = line.toLowerCase(); return !terms.some((t) => l.includes(t)) && !STAPLE.test(l); });
      list.push({ i, hit: hit.length, need, score: hit.length * 10 - need.length * 2 + (isSimple(r) ? 3 : 0) });
    });
    list.sort((a, b) => b.score - a.score);
    return { terms, list: list.slice(0, 12) };
  }
  function pantryModal() {
    S.backTo = "pantry";
    let h = "<h2>🥕 What can I make?</h2><p class=\"muted\">List a few ingredients you have, separated by commas. Pantry staples like oil, salt and spices are assumed.</p>" +
      '<input id="pantryQ" class="search" placeholder="e.g. chicken, rice, broccoli" value="' + esc(S.pantryQ) + '">' +
      '<label class="plabel">Dietary' + dietSelect("pantryDiet") + "</label>" +
      '<div class="row gap"><button class="btn" data-a="pantryGo">Find recipes</button>' + (aiKey() ? '<button class="btn ghost" data-a="pantryAI">✨ Ask AI for an idea</button>' : "") + "</div>" +
      '<div id="pantryRes">' + pantryResults() + "</div>";
    openModal(h);
  }
  function pantryResults() {
    if (!S.pantryQ.trim()) return "";
    const { terms, list } = pantryMatches(S.pantryQ);
    if (!list.length) return '<p class="muted">No recipes use those yet. Try fewer or more common ingredients' + (aiKey() ? ", or ask AI for an idea." : ".") + "</p>";
    return '<p class="muted">' + list.length + " ideas for " + esc(terms.join(", ")) + ":</p>" + list.map((m) => {
      const r = RECIPES[m.i];
      return '<div class="res tap" data-a="planRecipe" data-v="' + m.i + '"><div><div class="exn">' + esc(r.name) + '</div><div class="muted">Uses ' + m.hit + " of yours · " + r.cal + " cal · " + r.p + " g protein · " + esc(r.time) + "</div>" +
        (m.need.length ? '<div class="muted small">Also need: ' + esc(m.need.slice(0, 4).map((x) => x.replace(/^[\d\/\.\s]+(lb|oz|cup|cups|tbsp|tsp|slices?|scoops?)?\s*/i, "")).join(", ")) + (m.need.length > 4 ? "…" : "") + "</div>" : '<div class="ok small">You have everything</div>') + "</div></div>";
    }).join("");
  }
  const AI_RECIPE = "You are a home-cooking assistant inside a calorie and protein tracking app. Suggest ONE simple meal (30 minutes or less, beginner friendly) that uses mainly the ingredients given, plus common pantry staples. " +
    "Prefer a high-protein, moderate-calorie dish. Respect any dietary restriction given. Return ONLY JSON in this exact shape: " +
    '{"name":"","servings":2,"time":"20 min","ingredients":["amount + item"],"steps":["short step"],"calories_per_serving":0,"protein_g_per_serving":0}. Use at most 8 ingredients and 5 steps. Round calories to the nearest 5.';
  async function pantryAI() {
    const out = $("#pantryRes"); const q = S.pantryQ.trim();
    if (!q) { out.innerHTML = '<p class="muted">Type a few ingredients first.</p>'; return; }
    if (!navigator.onLine) { out.innerHTML = '<p class="bad">You are offline. AI ideas need an internet connection.</p>'; return; }
    out.innerHTML = '<p class="muted">Thinking up a recipe…</p>';
    try {
      const diet = S.rf.diet !== "Any" ? " Dietary restriction: " + DIETS.find((x) => x[0] === S.rf.diet)[1] + "." : "";
      const txt = await callClaude("Ingredients on hand: " + q + "." + diet, null, AI_RECIPE);
      const j = JSON.parse((txt.match(/\{[\s\S]*\}/) || [""])[0]);
      if (!j.name) throw new Error("No recipe came back. Try again.");
      const cal = Math.max(0, Math.round(+j.calories_per_serving || 0)), p = Math.max(0, Math.round(+j.protein_g_per_serving || 0));
      MCTX = { kind: "aiRecipe", name: String(j.name).slice(0, 80), cal, p };
      out.innerHTML = '<div class="card airec"><div class="exn">' + esc(j.name) + ' <span class="tag gray">AI</span></div><div class="muted">' + esc(j.servings || 2) + " servings · " + esc(j.time || "") + " · about " + cal + " cal and " + p + " g protein per serving</div>" +
        "<h3>Ingredients</h3><ul>" + (j.ingredients || []).map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul><h3>Steps</h3><ol>" + (j.steps || []).map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" +
        '<button class="btn wide green" data-a="aiRecipeLog">Log 1 serving</button><p class="muted small">AI estimates can be off by 10-25%.</p></div>';
    } catch (e) { out.innerHTML = '<p class="bad">' + esc(e.message || "Something went wrong.") + "</p>"; }
  }

  function recipeModal(i) {
    const r = RECIPES[i];
    const dm = defaultMeal(r);
    MCTX = { kind: "recipe", i, qty: 1, meal: dm };
    openModal('<h2>' + esc(r.name) + '</h2><div class="muted">' + r.serv + " servings · " + esc(r.time) + " · " + r.cal + " cal, " + r.p + " g protein" + (r.nc != null ? ", " + r.nc + " g net carbs" : "") + " per serving" + (r.keto ? " · Keto" : "") + "</div>" +
      (dietTags(r).length ? '<div class="dietline">' + dietTags(r).map(esc).join(" · ") + "</div>" : "") +
      (S.backTo ? '<button class="btn ghost" data-a="' + S.backTo + '">‹ Back</button>' : "") +
      "<h3>Ingredients</h3><ul>" + r.ing.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul><h3>Steps</h3><ol>" + r.steps.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" +
      '<h3>Log it</h3><div class="chips">' + MEALS.map((m) => '<button class="chip ' + (m === dm ? "on" : "") + '" data-a="rmeal" data-v="' + m + '">' + m + "</button>").join("") + "</div>" +
      '<div class="stepper"><button data-a="qty" data-v="-0.5">−</button><span id="qv">1</span><button data-a="qty" data-v="0.5">+</button></div><div class="muted center">servings, logged to ' + esc(fmtDate(S.date)) + '</div>' +
      '<div class="center big" id="qcal">' + r.cal + ' cal</div><button class="btn wide green" data-a="logRecipe">Add to food log</button>');
  }

  // ---------- backup ----------
  function backupBlob() {
    const data = JSON.stringify({ app: "FitJourney", exported: new Date().toISOString(), data: DB }, null, 1);
    return new Blob([data], { type: "application/json" });
  }
  function markBackup() { DB.settings.lastBackup = new Date().toISOString(); save(); render(); }
  function doBackup() {
    if (MS && MS.saveFile) {
      const where = MS.saveFile("fitjourney-backup-" + today() + ".json", JSON.stringify({ app: "FitJourney", exported: new Date().toISOString(), data: DB }, null, 1));
      if (where) { markBackup(); toast("Backup saved to " + where); } else toast("Could not save the backup");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(backupBlob());
    a.download = "fitjourney-backup-" + today() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    markBackup();
    toast("Backup saved to your Downloads folder");
  }
  async function shareBackup() {
    const file = new File([backupBlob()], "fitjourney-backup-" + today() + ".json", { type: "application/json" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Fit Journey backup" }); markBackup(); }
      else doBackup();
    } catch (e) { if (e.name !== "AbortError") doBackup(); }
  }
  function doRestore(file) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const obj = JSON.parse(fr.result);
        const data = obj.data || obj;
        if (!data.days || !data.settings) throw new Error("This does not look like a Fit Journey backup file.");
        const n = Object.keys(data.days).length;
        if (!confirm("Restore " + n + " days of history? This replaces everything currently on this phone.")) return;
        DB = data; load2(); save(); S.date = today(); render(); toast("Restore complete");
      } catch (e) { alert("Restore failed: " + e.message); }
    };
    fr.readAsText(file);
  }
  function load2() { localStorage.setItem(KEY, JSON.stringify(DB)); load(); }

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // ---------- render ----------
  function render() {
    const views = { today: viewToday, workout: viewWorkout, food: viewFood, recipes: viewRecipes, calendar: viewCalendar, more: viewMore };
    $("#main").innerHTML = views[S.tab]();
    checkAwards(!render._booted); render._booted = true;
    document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === S.tab));
  }

  // ---------- swipe between Tracker calendars ----------
  let swX = null, swY = 0, swT = 0;
  document.addEventListener("touchstart", (e) => {
    swX = null;
    if (S.tab !== "calendar" || e.touches.length !== 1 || e.target.closest("#modal, input, select, textarea")) return;
    if ($("#modal").classList.contains("show")) return;
    swX = e.touches[0].clientX; swY = e.touches[0].clientY; swT = Date.now();
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (swX === null) return;
    const t = e.changedTouches[0], dx = t.clientX - swX, dy = t.clientY - swY;
    swX = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - swT > 800) return;
    const i = CAL_MODES.findIndex((m) => m[0] === S.calMode), n = i + (dx < 0 ? 1 : -1);
    if (n < 0 || n >= CAL_MODES.length) return;
    S.calMode = CAL_MODES[n][0];
    render();
    const m = $("#main");
    m.classList.remove("swl", "swr"); void m.offsetWidth; m.classList.add(dx < 0 ? "swl" : "swr");
    setTimeout(() => m.classList.remove("swl", "swr"), 300);
  }, { passive: true });

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-a]");
    if (!el) return;
    if (el.tagName === "INPUT") return;
    const a = el.dataset.a, v = el.dataset.v;
    const d = () => day(S.date);
    switch (a) {
      case "tab": S.tab = v; render(); window.scrollTo(0, 0); break;
      case "day": S.date = addDays(S.date, +v); render(); break;
      case "gotoday": S.date = today(); render(); break;
      case "openDay": S.date = v; S.tab = "today"; render(); window.scrollTo(0, 0); break;
      case "setType": {
        const dd = d(); dd.workout = dd.workout || {};
        if (v === "rest") { dd.workout.type = null; dd.workout.done = false; dd.viewRest = true; }
        else { dd.rest = false; delete dd.viewRest; dd.workout.type = v; dd.workout.checks = {}; dd.workout.done = false; }
        save(); render(); break;
      }
      case "shuffle": { const t = effectiveType(S.date); const w = (d().workout = d().workout || {}); w.shuffle = (w.shuffle || 0) + 1; w.checks = {}; if (!w.type && t !== "rest") w.type = t; save(); render(); break; }
      case "check": { const t = effectiveType(S.date); const w = (d().workout = d().workout || {}); if (!w.type && t !== "rest") w.type = t; w.checks = w.checks || {}; w.checks[v] = !w.checks[v]; refreshWorkoutCal(S.date); save(); render(); break; }
      case "complete": {
        const t = effectiveType(S.date); const dd = d(); const w = (dd.workout = dd.workout || {});
        if (!w.type) w.type = t === "rest" && !(w.extra && w.extra.length) ? "walk" : t;
        w.done = !w.done; dd.rest = false;
        if (w.done) {
          w.level = w.level || DB.settings.level || "novice"; PLAN_CACHE = {};
          const plan = buildPlan(S.date); const anyCk = Object.keys(w.checks || {}).some((x) => w.checks[x]);
          if (!anyCk) { w.checks = {}; plan.blocks.forEach((b) => b.items.forEach((it) => (w.checks[it.key] = true))); }
          w.cal = workoutCal(S.date); toast("Nice work! " + w.cal + " cal logged.");
        } else { delete w.cal; }
        save(); render(); break;
      }
      case "rest": {
        const dd = d(); dd.rest = !dd.rest; if (dd.rest && dd.workout) dd.workout.done = false; delete dd.viewRest; save(); render();
        if (dd.rest) toast("Rest day logged (blue)"); break;
      }
      case "addFood": foodModal(v); break;
      case "chain": {
        MCTX.chain = v;
        document.querySelectorAll('[data-a="chain"]').forEach((b) => b.classList.toggle("on", b.dataset.v === v));
        renderFoodResults($("#fq").value); break;
      }
      case "pickFood": {
        const f = MCTX.list[+v]; MCTX.sel = f; MCTX.qty = 1; MCTX.fromAI = false;
        $("#fres").innerHTML = qtyPanel(f[0], f[1], f[2], f[3], "confirmFood"); break;
      }
      case "qty": {
        MCTX.qty = Math.max(0.5, Math.round((MCTX.qty + +v) * 2) / 2);
        $("#qv").textContent = fmtQty(MCTX.qty);
        const cal = MCTX.kind === "recipe" ? RECIPES[MCTX.i].cal : MCTX.sel[2];
        $("#qcal").textContent = Math.round(cal * MCTX.qty) + " cal"; break;
      }
      case "aiLookup": aiLookup(); break;
      case "photoFood": photoModal(v); break;
      case "photoDrop": MCTX.aiList.splice(+v, 1); if (MCTX.aiList.length) renderPhotoResult(null); else $("#photoRes").innerHTML = '<p class="muted">Nothing left. Take another photo.</p>'; break;
      case "photoConfirm": {
        const dd = d(); dd.food = dd.food || [];
        MCTX.aiList.forEach((f) => dd.food.push({ id: uid(), meal: MCTX.meal, name: f[0], serving: f[1], qty: 1, cal: f[2], p: f[3], base: f.slice(), photo: true }));
        save(); closeModal(); render(); toast("Added to " + MCTX.meal); break;
      }
      case "addAllAI": {
        const dd = d(); dd.food = dd.food || [];
        MCTX.aiList.forEach((f) => {
          dd.food.push({ id: uid(), meal: MCTX.meal, name: f[0], serving: f[1], qty: 1, cal: f[2], p: f[3], base: f.slice() });
          if (!DB.customFoods.some((c) => c.name.toLowerCase() === f[0].toLowerCase() && c.serving === f[1])) DB.customFoods.unshift({ name: f[0], serving: f[1], cal: f[2], p: f[3] });
        });
        save(); closeModal(); render(); toast("Added " + MCTX.aiList.length + " items"); break;
      }
      case "pickAI": {
        const f = MCTX.aiList[+v]; MCTX.sel = f; MCTX.qty = 1; MCTX.fromAI = true;
        $("#aiRes").innerHTML = qtyPanel(f[0], f[1], f[2], f[3], "confirmFood") + '<label class="switch"><input type="checkbox" id="aiSave" checked> <span>Save to My foods for next time</span></label>'; break;
      }
      case "saveAIKey": {
        const k = $("#sKey").value.trim();
        try { if (k) localStorage.setItem(AI_KEY, k); else localStorage.removeItem(AI_KEY); } catch (e) {}
        toast(k ? "API key saved on this phone" : "API key removed"); render(); break;
      }
      case "testAIKey": testAIKey(); break;
      case "confirmFood": {
        const f = MCTX.sel, dd = d(); dd.food = dd.food || [];
        if (MCTX.fromAI && $("#aiSave") && $("#aiSave").checked && !DB.customFoods.some((c) => c.name.toLowerCase() === f[0].toLowerCase() && c.serving === f[1])) DB.customFoods.unshift({ name: f[0], serving: f[1], cal: f[2], p: f[3] || 0 });
        dd.food.push({ id: uid(), meal: MCTX.meal, name: f[0], serving: f[1], qty: MCTX.qty, cal: Math.round(f[2] * MCTX.qty), p: Math.round((f[3] || 0) * MCTX.qty), base: [f[0], f[1], f[2], f[3] || 0] });
        save(); closeModal(); render(); toast("Added " + f[0]); break;
      }
      case "addCustomFood": {
        const name = $("#cName").value.trim(), serving = $("#cServ").value.trim() || "1 serving", cal = Math.round(+$("#cCal").value), p = Math.round(+$("#cPro").value || 0);
        if (!name || !(cal >= 0) || $("#cCal").value === "") { alert("Enter a name and calories."); return; }
        if ($("#cSave").checked && !DB.customFoods.some((c) => c.name.toLowerCase() === name.toLowerCase())) DB.customFoods.unshift({ name, serving, cal, p });
        MCTX.sel = [name, serving, cal, p]; MCTX.qty = 1; MCTX.fromAI = false;
        $("#fres").innerHTML = qtyPanel(name, serving, cal, p, "confirmFood");
        el.closest("details").open = false; save(); break;
      }
      case "delFood": { const dd = d(); dd.food = (dd.food || []).filter((f) => f.id !== v); save(); closeModal(); render(); break; }
      case "editFood": editModal("food", v); break;
      case "editDrink": editModal("drink", v); break;
      case "emeal": MCTX.meal = v; document.querySelectorAll('[data-a="emeal"]').forEach((b) => b.classList.toggle("on", b.dataset.v === v)); break;
      case "saveEdit": {
        const dd = d(), list = MCTX.ek === "food" ? dd.food || [] : dd.drinks || [];
        const f = list.find((x) => x.id === MCTX.id); if (!f) { closeModal(); break; }
        const q = parseFloat($("#eQty").value), c = parseInt($("#eCal").value, 10);
        if (!(q >= 0) || !(c >= 0)) { alert("Enter servings and calories."); return; }
        f.qty = q; f.cal = c;
        if (MCTX.ek === "food") { f.p = Math.max(0, parseInt($("#eP").value, 10) || 0); f.meal = MCTX.meal; }
        save(); closeModal(); render(); toast("Updated"); break;
      }
      case "addWalk": {
        const min = parseFloat($("#wkMin").value), mph = parseFloat($("#wkMph").value), inc = parseFloat($("#wkInc").value) || 0;
        if (!(min > 0 && min < 600) || !(mph > 0 && mph < 15) || inc < 0 || inc > 30) { alert("Enter minutes, speed (mph) and incline (%)."); return; }
        const dd = d(); dd.walks = dd.walks || [];
        dd.walks.push({ id: uid(), min, mph, incline: inc, miles: Math.round(min / 60 * mph * 100) / 100, cal: walkBurn(min, mph, inc, weightLbOn(S.date)), at: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
        DB.lastWalk = { min, mph, incline: inc }; dd.rest = false;
        save(); render(); toast("Walk logged: day is green"); break;
      }
      case "walkKind": S.walkKind = v; DB.lastWalkKind = v; save(); render(); break;
      case "addOutdoor": {
        const w = readOutdoor();
        if (!(w.min > 0 && w.min < 600) || !(w.mph > 0 && w.mph < 8)) { toast(w.mph >= 8 ? "That distance is too fast for a walk. Check minutes and miles." : "Enter how many minutes you walked."); return; }
        const dd = d(); dd.walks = dd.walks || [];
        const miles = w.dist > 0 ? Math.round(w.dist * 100) / 100 : Math.round((w.min / 60) * w.mph * 100) / 100;
        dd.walks.push({ id: uid(), kind: "outdoor", min: w.min, mph: w.mph, grade: w.grade, incline: w.grade, miles, cal: walkBurn(w.min, w.mph, w.grade, weightLbOn(S.date)), at: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
        DB.lastOutdoor = { min: w.min, mph: PACES.some((p) => +p[0] === w.mph) ? w.mph : 3, grade: w.grade }; dd.rest = false;
        save(); render(); toast("Walk logged: day is green"); break;
      }
      case "delWalk": { const dd = d(); dd.walks = (dd.walks || []).filter((w) => w.id !== v); save(); render(); break; }
      case "addDrink": drinkModal(); break;
      case "pickDrink": {
        const f = MCTX.list[+v]; MCTX.sel = f; MCTX.qty = 1;
        $("#dres").innerHTML = qtyPanel(f[0], f[1], f[2], 0, "confirmDrink"); break;
      }
      case "confirmDrink": {
        const f = MCTX.sel, dd = d(); dd.drinks = dd.drinks || [];
        dd.drinks.push({ id: uid(), name: f[0], serving: f[1], qty: MCTX.qty, cal: Math.round(f[2] * MCTX.qty) });
        save(); closeModal(); render(); toast("Added " + fmtQty(MCTX.qty) + " × " + f[0]); break;
      }
      case "addCustomDrink": {
        const name = $("#dName").value.trim(), serving = $("#dServ").value.trim() || "1 drink", cal = Math.round(+$("#dCal").value);
        if (!name || $("#dCal").value === "") { alert("Enter a name and calories."); return; }
        DB.customDrinks.unshift({ name, serving, cal }); save();
        MCTX.sel = [name, serving, cal]; MCTX.qty = 1;
        $("#dres").innerHTML = qtyPanel(name, serving, cal, 0, "confirmDrink"); el.closest("details").open = false; break;
      }
      case "delDrink": { const dd = d(); dd.drinks = (dd.drinks || []).filter((f) => f.id !== v); save(); closeModal(); render(); break; }
      case "recipe": S.backTo = null; recipeModal(+v); break;
      case "rmeal": MCTX.meal = v; document.querySelectorAll('[data-a="rmeal"]').forEach((b) => b.classList.toggle("on", b.dataset.v === v)); break;
      case "logRecipe": {
        const r = RECIPES[MCTX.i], dd = d(); dd.food = dd.food || [];
        dd.food.push({ id: uid(), meal: MCTX.meal, name: r.name, serving: "1 serving", qty: MCTX.qty, cal: Math.round(r.cal * MCTX.qty), p: Math.round(r.p * MCTX.qty), base: [r.name, "1 serving", r.cal, r.p] });
        save(); closeModal(); toast("Logged to " + MCTX.meal); break;
      }
      case "rfilter": S.recipeFilter = v; render(); break;
      case "quickRecipe": {
        const r = RECIPES[+v], dd = d(), meal = defaultMeal(r); dd.food = dd.food || [];
        dd.food.push({ id: uid(), meal, name: r.name, serving: "1 serving", qty: 1, cal: r.cal, p: r.p, base: [r.name, "1 serving", r.cal, r.p] });
        save(); toast("Added to " + meal + " · " + r.cal + " cal"); break;
      }
      case "rMore": S.rShow += 40; render(); break;
      case "mealPlan": planModal(); break;
      case "nEdit": nEditModal(+v); break;
      case "nAdd": nEditModal(-1); break;
      case "nReset": DB.settings.notifs = null; DB.settings.remind = null; notifCfg(); save(); render(); toast("Notifications reset to defaults"); break;
      case "neDay": { const k = +v; MCTX.n.days[k] = !MCTX.n.days[k]; el.classList.toggle("on", MCTX.n.days[k]); break; }
      case "neSave": {
        const n = readNotifForm(), c = notifCfg();
        if (!n.days.some(Boolean)) { toast("Pick at least one day"); break; }
        if (MCTX.i < 0) c.list.push(n); else c.list[MCTX.i] = n;
        save(); closeModal(); render(); toast("Saved: " + fmtTime(n.time) + " · " + daysText(n.days)); break;
      }
      case "neTest": { const n = readNotifForm(); if (MS && MS.testNotification) { MS.testNotification(JSON.stringify(n)); toast("Test sent. Check your notifications."); } break; }
      case "neDel": { const c = notifCfg(); const n = c.list.splice(MCTX.i, 1)[0]; save(); closeModal(); render(); toast("Deleted: " + n.title); break; }
      case "fuckit": { const dd = day(S.date); dd.fuckit = !dd.fuckit; save(); render(); toast(dd.fuckit ? "🍕 " + FI_NAME + " logged. Purple on the calendar, streaks paused." : FI_NAME + " removed"); break; }
      case "colors": colorsModal(); break;
      case "colorsReset": { const all = DB.settings.colors || {}; delete all[S.calMode]; DB.settings.colors = all; save(); closeModal(); render(); toast("Colors reset"); break; }
      case "colorsSave": {
        const mode = S.calMode, c = colorCfg(mode);
        if (mode === "exercise") c.by = $("#coBy").value;
        const gEl = $("#coG"), yEl = $("#coY");
        if (gEl && yEl) {
          let g = parseFloat(gEl.value), y = parseFloat(yEl.value);
          if (!isFinite(g) || !isFinite(y)) { toast("Enter both numbers"); break; }
          if (mode === "exercise" || mode === "water" || mode === "steps") { if (y > g) [g, y] = [y, g]; if (y < 0) y = 0; }
          else { if (y < g) [g, y] = [y, g]; }
          if (mode === "drinks") { g = Math.max(0, Math.round(g)); y = Math.max(g, Math.round(y)); }
          c.g = g; c.y = y;
        }
        DB.settings.colors = Object.assign({}, DB.settings.colors || {}, { [mode]: c });
        save(); closeModal(); render(); toast("Tracker colors updated"); break;
      }
      case "msSite": if (MS && MS.switchSite) MS.switchSite(); break;
      case "msOpen": if (MS && MS.openSteps) MS.openSteps(); break;
      case "addEx": addExModal(); break;
      case "editEx": editExModal(v); break;
      case "addExSave": {
        const dd = d(), w = (dd.workout = dd.workout || {}); const t = effectiveType(S.date);
        if (!w.type && t !== "rest") w.type = t;
        w.extra = w.extra || []; const e = readExForm(); e.id = MCTX.exId; e.uid = uid();
        w.extra.push(e); refreshWorkoutCal(S.date); save(); closeModal(); render(); toast("Added " + EX[e.id].n); break;
      }
      case "editExSave": {
        const dd = d(), w = (dd.workout = dd.workout || {}); const e = readExForm();
        if (MCTX.uid) { const x = (w.extra || []).find((q) => q.uid === MCTX.uid); if (x) Object.assign(x, e); }
        else { const t = effectiveType(S.date); if (!w.type && t !== "rest") w.type = t; w.edits = w.edits || {}; w.edits[MCTX.key] = e; }
        refreshWorkoutCal(S.date); save(); closeModal(); render(); toast("Updated"); break;
      }
      case "resetEx": { const w = d().workout || {}; if (w.edits) delete w.edits[MCTX.key]; refreshWorkoutCal(S.date); save(); closeModal(); render(); break; }
      case "removeEx": { const w = d().workout || {}; w.extra = (w.extra || []).filter((q) => q.uid !== MCTX.uid); if (w.checks) delete w.checks["x_" + MCTX.uid]; refreshWorkoutCal(S.date); save(); closeModal(); render(); toast("Removed"); break; }
      case "water": { const dd = day(S.date); const before = waterOz(dd); dd.water = Math.max(0, before + +v); save(); render(); if (before < waterGoal() && dd.water >= waterGoal()) toast("💧 Water goal reached!"); break; }
      case "supp": { const dd = day(S.date); dd.supp = !dd.supp; save(); render(); if (dd.supp) toast("💊 Supplements logged"); break; }
      case "planNew": S.planShuffle++; planModal(); break;
      case "planRecipe": recipeModal(+v); break;
      case "planLog": { const it = MCTX.plan.items[+v]; logPlanItem(it); save(); render(); toast("Added to " + it.meal + " · " + it.cal + " cal"); planModal(); break; }
      case "planLogAll": { const n = MCTX.plan.items.length, c = MCTX.plan.cal; MCTX.plan.items.forEach(logPlanItem); save(); closeModal(); render(); toast("Logged " + n + " items · " + c.toLocaleString() + " cal"); break; }
      case "pantry": pantryModal(); break;
      case "pantryGo": S.pantryQ = $("#pantryQ").value; $("#pantryRes").innerHTML = pantryResults(); break;
      case "pantryAI": S.pantryQ = $("#pantryQ").value; pantryAI(); break;
      case "aiRecipeLog": { const m = defaultMeal({ meal: ["Dinner"] }); const dd = day(S.date); dd.food = dd.food || []; dd.food.push({ id: uid(), meal: m, name: MCTX.name, serving: "1 serving", qty: 1, cal: MCTX.cal, p: MCTX.p, base: [MCTX.name, "1 serving", MCTX.cal, MCTX.p] }); save(); closeModal(); render(); toast("Added to " + m + " · " + MCTX.cal + " cal"); break; }
      case "wRange": S.wRange = v; try { localStorage.setItem("fj_wrange", v); } catch (e) {} render(); if (MCTX.kind === "weight" && $("#modal").classList.contains("show")) weightHistoryModal(); break;
      case "weightHistory": weightHistoryModal(); break;
      case "calMode": S.calMode = v; render(); break;
      case "year": S.calYear += +v; render(); break;
      case "addWeight": {
        const lb = parseFloat($("#wIn").value);
        if (!(lb > 50 && lb < 700)) { alert("Enter your weight in pounds."); return; }
        DB.weights = DB.weights.filter((w) => w.date !== S.date); DB.weights.push({ date: S.date, lb: Math.round(lb * 10) / 10 });
        save(); render(); toast("Weight logged"); break;
      }
      case "delWeight": DB.weights = DB.weights.filter((w) => w.date !== v); save(); render(); if (MCTX.kind === "weight" && $("#modal").classList.contains("show")) weightHistoryModal(); break;
      case "delCustom": DB.customFoods.splice(+v, 1); save(); render(); break;
      case "saveSettings": {
        const cal = parseInt($("#sCal").value, 10), pro = parseInt($("#sPro").value, 10);
        if (cal >= 1000 && cal <= 5000) DB.settings.calGoal = cal;
        if (pro >= 0 && pro <= 400) DB.settings.proteinGoal = pro;
        const wg = parseInt($("#sWater").value, 10); if (wg >= 16 && wg <= 300) DB.settings.waterGoal = wg;
        const sg = parseInt($("#sSteps").value, 10); if (sg >= 500 && sg <= 100000) DB.settings.stepGoal = sg;
        DB.settings.alcoholCounts = $("#sAlc").checked;
        DB.settings.exercisePct = parseInt($("#sEx").value, 10);
        DB.settings.keepScreenOn = $("#sScreen").checked; applyScreenOn();
        if ($("#sStart").value) DB.settings.startDate = $("#sStart").value;
        save(); render(); toast("Settings saved"); break;
      }
      case "backup": doBackup(); break;
      case "shareBackup": shareBackup(); break;
      case "restore": $("#fileIn").click(); break;
      case "wipe":
        if (confirm("Erase ALL Fit Journey data on this phone? Back up first if you might want it.") && confirm("Are you sure? This cannot be undone.")) { localStorage.removeItem(KEY); load(); render(); toast("All data erased"); }
        break;
      case "closeModal": closeModal(); break;
      case "fav": {
        const f = favList(), i = f.indexOf(v);
        if (i >= 0) { f.splice(i, 1); toast("Removed from favorites"); } else { f.push(v); toast("⭐ " + EX[v].n + " added to favorites"); }
        save(); render(); break;
      }
      case "tToggle": toggleTimer(v, +el.dataset.s); break;
      case "tReset": resetTimer(v, +el.dataset.s); break;
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "eQty" && MCTX.kind === "edit") {
      const q = parseFloat(e.target.value) || 0;
      $("#eCal").value = Math.round(MCTX.perCal * q);
      if ($("#eP")) $("#eP").value = Math.round(MCTX.perP * q);
    }
    if (["owMin", "owPace", "owTer", "owDist"].includes(e.target.id)) {
      const w = readOutdoor(); $("#owEst").textContent = w.mph > 0 && w.mph < 8 ? "≈ " + walkBurn(w.min, w.mph, w.grade, weightLbOn(S.date)) + " cal burned" + (w.dist > 0 ? " · " + w.mph + " mph" : "") : "Check minutes and distance";
    }
    if (["wkMin", "wkMph", "wkInc"].includes(e.target.id)) {
      const est = walkBurn(parseFloat($("#wkMin").value) || 0, parseFloat($("#wkMph").value) || 0, parseFloat($("#wkInc").value) || 0, weightLbOn(S.date));
      $("#wkEst").textContent = "≈ " + est + " cal burned";
    }
    if (e.target.id === "fq") renderFoodResults(e.target.value);
    if (e.target.id === "dq") {
      const q = e.target.value.trim().toLowerCase();
      const all = DB.customDrinks.map((d) => [d.name, d.serving, d.cal, true]).concat(DRINKS);
      MCTX.list = all.filter((f) => !q || q.split(/\s+/).every((t) => f[0].toLowerCase().includes(t)));
      $("#dres").innerHTML = drinkRows(MCTX.list);
    }
    if (e.target.id === "rq") {
      S.recipeQ = e.target.value; S.rShow = 40; const pos = e.target.selectionStart; render();
      const i = $("#rq"); i.focus(); i.setSelectionRange(pos, pos);
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset && e.target.dataset.a === "heel") {
      const w = (day(S.date).workout = day(S.date).workout || {});
      w.heelSore = e.target.checked; w.checks = {}; save(); render();
    }
    if (e.target.id === "sRangeSel") { S.sRange = e.target.value; try { localStorage.setItem("fj_srange", S.sRange); } catch (x) {} render(); }
    if (e.target.id === "lvSel") {
      const w = peekDay(S.date).workout;
      if (w && w.done) { w.level = e.target.value; }
      DB.settings.level = e.target.value; if (w && !w.done) w.checks = {};
      save(); render(); toast(LV_NAME[LEVELS[e.target.value]] + " workouts");
    }
    if (e.target.id === "chainSel") { MCTX.chain = e.target.value; renderFoodResults($("#fq").value); }
    if (["rfPro", "rfMeth", "rfMeal", "rfDiet"].includes(e.target.id)) {
      S.rf = { pro: $("#rfPro").value, meth: $("#rfMeth").value, meal: $("#rfMeal").value, diet: $("#rfDiet").value }; S.rShow = 40; render();
    }
    if (e.target.id === "exPick") { MCTX.exId = e.target.value; $("#exCue").textContent = EX[MCTX.exId].c; $("#exFormWrap").innerHTML = exForm(MCTX.exId, null, "", ""); updateExPrev(); }
    if (["exSets", "exReps", "exSecs", "exEach"].includes(e.target.id)) { if (e.target.id === "exSecs" && e.target.value) $("#exReps").value = ""; if (e.target.id === "exReps" && e.target.value) $("#exSecs").value = ""; updateExPrev(); }
    if (e.target.classList && e.target.classList.contains("wcfg")) { const c = widgetCfg(); c[e.target.dataset.k] = e.target.checked; DB.settings.widget = c; save(); toast("Widget updated"); }
    if (e.target.id === "coBy") { const c = colorCfg("exercise"); c.by = e.target.value; if (EX_DEF[c.by] && (!DB.settings.colors || !DB.settings.colors.exercise || DB.settings.colors.exercise.by !== c.by)) Object.assign(c, EX_DEF[c.by]); DB.settings.colors = Object.assign({}, DB.settings.colors || {}, { exercise: c }); colorsModal(); }
    if (e.target.id === "nAll") { notifCfg().on = e.target.checked; save(); render(); toast(e.target.checked ? "Notifications on" : "All notifications off"); }
    if (e.target.classList && e.target.classList.contains("nOn")) { const n = notifCfg().list[+e.target.dataset.i]; n.on = e.target.checked; save(); toast((n.on ? "On: " : "Off: ") + n.title); }
    if (e.target.id === "neTopic") {
      const n = MCTX.n, old = N_TOPICS[n.topic], nt = N_TOPICS[e.target.value];
      if (!$("#neTitle").value.trim() || $("#neTitle").value === old.title) $("#neTitle").value = nt.title;
      if (!$("#neMsg").value.trim() || $("#neMsg").value === old.msg) $("#neMsg").value = nt.msg;
      n.topic = e.target.value; $("#neCond").textContent = "Sends " + nt.cond + ".";
    }
    if (["rmOn", "rmT1", "rmT2", "rmVit", "rmT3"].includes(e.target.id)) {
      DB.settings.remind = { on: $("#rmOn").checked, t1: $("#rmT1").value || "18:00", t2: $("#rmT2").value || "20:00", vit: $("#rmVit").checked, t3: $("#rmT3").value || "18:30" };
      save();
      const r = DB.settings.remind;
      toast(/rmVit|rmT3/.test(e.target.id) ? (r.vit ? "Vitamin reminder at " + fmtTime(r.t3) : "Vitamin reminder off") : r.on ? "Exercise reminders at " + fmtTime(r.t1) + " and " + fmtTime(r.t2) : "Exercise reminders off");
    }
    if (e.target.id === "planDiet") { S.rf.diet = e.target.value; S.planShuffle = 0; planModal(); }
    if (e.target.id === "pantryDiet") { S.rf.diet = e.target.value; pantryModal(); }
    if (e.target.id === "photoIn" && e.target.files[0]) { photoEstimate(e.target.files[0]); e.target.value = ""; }
    if (e.target.id === "fileIn" && e.target.files[0]) { doRestore(e.target.files[0]); e.target.value = ""; }
  });
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("input", (e) => { if (["exSets", "exReps", "exSecs"].includes(e.target.id)) { if (e.target.id === "exSecs" && e.target.value) $("#exReps").value = ""; if (e.target.id === "exReps" && e.target.value) $("#exSecs").value = ""; updateExPrev(); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "pantryQ") { e.preventDefault(); S.pantryQ = e.target.value; $("#pantryRes").innerHTML = pantryResults(); e.target.blur(); } });

  // ---------- boot ----------
  load();
  save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
  // refresh "today" when app resumes on a new day
  let lastToday = today();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Object.values(TIMERS).some((t) => t.running)) tick();
    applyScreenOn();
    if (!document.hidden && today() !== lastToday) { if (S.date === lastToday) S.date = today(); lastToday = today(); render(); }
  });
  if (MS) { syncSteps(); takeWidgetTaps(); save(); setInterval(() => { if (!document.hidden) window.fjResume(); }, 30000); }
  render();
  applyScreenOn();
  document.addEventListener("pointerdown", () => { if (!wakeLock) applyScreenOn(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && MS) window.fjResume(); });
})();
