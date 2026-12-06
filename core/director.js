/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function () {
  "use strict";
  const e = (typeof window !== "undefined" ? window : globalThis).S9,
    { Core: t, State: a, Cmd: o, Stage: r, Timers: i, EventLog: n, cond: s } = e;
  let c = null;
  const l = { busy: !1, zones: [], shownOpp: {}, queue: [], ov: Promise.resolve(), ovBusy: !1 },
    d = () => a.s.flags,
    u = (e, t) => a.set("flags." + e, t),
    p = (e, t) => a.set("ui." + e, t),
    m = (e, t) => a.set("world." + e, t),
    f = (e) => {
      const a = t.clockToMin(e);
      return a < 720 ? a + 1440 : a;
    };
  async function y(e, t, a) {
    if (l.busy) return !1;
    l.busy = !0;
    const o = !(a && a.free);
    o && p("locked", !0);
    try {
      await t();
    } catch (t) {
      (console.error("[betik]", e, t), n.record(e, "script_error", { message: String(t && t.message) }));
    } finally {
      ((l.busy = !1), o && p("locked", !1));
    }
    return (l.pump(), !0);
  }
  ((l.init = function (e) {
    ((c = e), a.init(c));
    for (const e of c.triggers) e.done = !1;
    ((l.busy = !1),
      (l.zones = []),
      (l.shownOpp = {}),
      (l.queue = []),
      (l.ov = Promise.resolve()),
      (l.ovBusy = !1),
      (l.calib = null),
      (l.gen = null),
      (l.tour = null),
      (l.alarm = null),
      (l.form = null),
      (n.context = () => ({ sceneId: a.s.sceneId, clock: a.clockStr() })),
      l._wired ||
        ((l._wired = !0),
        o.on("interact", (e) => l.interact(e.objectId)),
        o.on("zones", (e) => {
          ((l.zones = e.zones || []), l.checkTriggers());
        }),
        o.on("opportunityVisible", (e) => l.opportunityVisible(e.id))));
  }),
    (l.start = function (e) {
      (n.start(Object.assign({ build: c.version, form: c.form }, e || {})),
        n.record("BOOT", "session_start", { dataVersion: c.version, form: c.form }),
        l.setScene("S0"),
        a.set("clock", f(c.scenes.S0.clock)),
        m("mood", c.scenes.S0.mood));
      const t = c.routines.start;
      for (const e in t) r.direct({ type: "routine", actor: e, name: t[e] });
      return y("s0Intro", v.s0Intro);
    }),
    (l.setScene = function (e) {
      a.s.sceneId !== e &&
        (a.s.sceneId && n.record(a.s.sceneId, "scene_end", {}),
        a.set("sceneId", e),
        n.record(e, "scene_start", { name: c.scenes[e].name }));
    }),
    (l.timeskip = async function (e, o, i) {
      const s = o || c.scenes[e].clock,
        d = e ? c.scenes[e].mood : a.s.world.mood;
      (p("timeskip", { clock: s.replace(":", "."), at: t.now() }),
        n.record("TIMESKIP", "timeskip", { to: s, scene: e || a.s.sceneId }),
        await r.direct(Object.assign({ type: "timeskip", clock: s, mood: d }, i || {})),
        e && l.setScene(e),
        a.set("clock", Math.max(a.s.clock, f(s))),
        m("mood", d),
        p("timeskip", null));
    }),
    (l.objective = function (e, t) {
      let a = e ? c.ui.objective[e] || e : null;
      if (a && t) for (const e in t) a = a.replace("{" + e + "}", t[e]);
      p("objective", a);
    }),
    (l.caption = function (e) {
      p("caption", { text: c.ui.captions[e], at: t.now() });
    }),
    (l.toast = function (e) {
      p("toast", { text: e, at: t.now() });
    }),
    (l.isAvailable = function (e) {
      const t = c.objects[e];
      return !(!t || !s(t.when)) && (!l.busy || (t.live && !a.s.ui.panel));
    }),
    (l.canPass = function (e, t) {
      const a = c.passages.find((a) => (a.from === e && a.to === t) || (a.from === t && a.to === e));
      return !a || s(a.when);
    }),
    (l.line = (e) => Object.assign({ id: e, speaker: c.speakers[c.lines[e].who] }, c.lines[e])),
    (l.run = y),
    (l.overlay = function (e, t) {
      return (
        (l.ov = l.ov.then(async () => {
          l.ovBusy = !0;
          try {
            await t();
          } catch (t) {
            (console.error("[üst]", e, t), n.record(e, "script_error", { message: String(t && t.message) }));
          } finally {
            l.ovBusy = !1;
          }
        })),
        l.ov
      );
    }),
    (l.enqueue = function (e, t) {
      (l.queue.push({ name: e, fn: t }), l.pump());
    }),
    (l.pump = function () {
      if (l.busy) return;
      const e = l.queue.shift();
      e ? y(e.name, e.fn) : l.checkTriggers();
    }),
    (l.checkTriggers = function () {
      for (const e of c.triggers)
        if (!e.done && (!l.busy || e.overlay) && l.zones.includes(e.zone) && s(e.when)) {
          if (((e.done = !0), !e.overlay)) return void y(e.run, () => v[e.run]());
          l.overlay(e.run, () => v[e.run]());
        }
    }),
    (l.interact = function (e) {
      if (!l.isAvailable(e)) return;
      const t = c.objects[e],
        a = async () => {
          n.record(e, "interact", {});
          const a = g[t.action];
          a && (await a(t, e));
        };
      l.busy && t.live
        ? (async function (e, t) {
            if (!l.liveBusy) {
              l.liveBusy = !0;
              try {
                await t();
              } catch (t) {
                (console.error("[canlı]", e, t),
                  n.record(e, "script_error", { message: String(t && t.message) }));
              } finally {
                l.liveBusy = !1;
              }
            }
          })("interact:" + e, a)
        : (o.clearPending(), y("interact:" + e, a, { free: !!t.free }));
    }),
    (l.opportunityVisible = function (e) {
      l.shownOpp[e] || ((l.shownOpp[e] = !0), n.record(e, "opportunity_shown", {}));
    }),
    (l.say = async function (e) {
      const t = l.line(e),
        i = {
          lineId: e,
          who: t.who,
          speaker: t.speaker,
          text: t.text,
          sceneId: a.s.sceneId,
          radio: !!t.radio,
          inner: !!t.inner,
        };
      (a.s.history.push(i),
        a.emit("history"),
        p("dialog", i),
        n.record(e, "line_seen", { who: t.who }),
        "player" === t.who || t.radio || r.direct({ type: "speaking", actor: t.who, on: !0 }),
        await o.waitFor((e) => "advance" === e.type),
        "player" === t.who || t.radio || r.direct({ type: "speaking", actor: t.who, on: !1 }));
    }),
    (l.sayAll = async function (e) {
      for (const t of e) await l.say(t);
      p("dialog", null);
    }),
    (l.choose = async function (e, r) {
      r = r || {};
      const s = c.choices[e],
        l = (e) => {
          let t = s.options[e];
          if (r.vars) for (const e in r.vars) t = t.replace("{" + e + "}", r.vars[e]);
          return t;
        },
        d = s.order.map((e) => ({ id: e, text: l(e) }));
      p("choice", { qid: e, options: d, prompt: r.prompt || null });
      const u = t.now();
      n.record(e, "choice_presented", { order: s.order.slice(), texts: r.vars ? d : void 0 });
      const m = (t) => "choose" === t.type && t.qid === e && null != s.options[t.optionId],
        f = null != r.timeoutMs ? r.timeoutMs : s.timeoutMs;
      let y;
      if (
        ((y = f
          ? await new Promise((t) => {
              const a = {
                pred: m,
                resolve: (a) => {
                  (i.cancel("choice:" + e), t(a));
                },
              };
              (o.waiters.push(a),
                i.add("choice:" + e, f, () => {
                  ((o.waiters = o.waiters.filter((e) => e !== a)), t(null));
                }));
            })
          : await o.waitFor(m)),
        p("choice", null),
        !y)
      )
        return (n.record(e, "choice_timeout", { afterMs: f }), null);
      const w = r.log || {};
      n.record(
        e,
        "choice_made",
        Object.assign(
          {
            choice: y.optionId,
            position: s.order.indexOf(y.optionId) + 1,
            latencyMs: t.now() - u,
            via: y.via || null,
            text: r.vars ? l(y.optionId) : void 0,
          },
          w,
        ),
      );
      const g = {
        lineId: e + ":" + y.optionId,
        who: "player",
        speaker: c.speakers.player,
        text: l(y.optionId),
        sceneId: a.s.sceneId,
        choice: !0,
      };
      return (
        a.s.history.push(g),
        a.emit("history"),
        p("dialog", g),
        await o.waitFor((e) => "advance" === e.type),
        p("dialog", null),
        y.optionId
      );
    }));
  const w = () => o.waitFor((e) => "panel" === e.type);
  ((l.closePanel = function () {
    a.s.ui.panel && o.dispatch({ type: "panel", action: "close", synthetic: !0 });
  }),
    (l.notebookAdd = function (e) {
      const t = c.notebook[e];
      (a.s.notebook.push({ id: e, title: t.title, text: t.text }),
        a.emit("notebook"),
        n.record(e, "notebook_added", {}),
        l.toast(c.ui.toast.notebookAdded));
    }));
  const g = (l.actions = {}),
    v = (l.scripts = {});
  ((g.lines = async (e) => {
    await l.sayAll(e.lines);
  }),
    (g.archive = async function (e) {
      const t = c.archive[e.archive];
      for (
        n.record(e.opportunity, "opened", {}),
          p("panel", { type: "archive", archiveId: e.archive, medium: t.medium, title: t.title, opened: !1 });
        ;
      ) {
        const o = await w();
        if ("close" === o.action) break;
        if ("open" === o.action || "play" === o.action) {
          const o = a.s.ui.panel;
          (o.opened ||
            (n.record(e.archive, "archive_opened", { medium: t.medium }),
            a.s.archiveFound.includes(e.archive) || a.s.archiveFound.push(e.archive),
            "audio" === t.medium && m("recorderPlayed", !0)),
            p("panel", Object.assign({}, o, { opened: !0, text: t.text })));
        }
      }
      p("panel", null);
    }),
    (g.travel = async function (e) {
      "hucre" !== e.to || d().calibAssigned
        ? d().araCall && "yemek" !== e.to && "ARA" === a.s.sceneId
          ? await l.sayAll(["ARA_CALL"])
          : (n.record("DOOR", "travel", { to: e.to }), await r.direct({ type: "travel", to: e.to }))
        : await l.sayAll(["DOOR_NOT_YET"]);
    }),
    (g.smalltalk = async function (e, t) {
      const o = e.talk && e.talk[a.s.sceneId];
      if (!o) return;
      const i = "TALK_" + t + "_" + a.s.sceneId;
      (n.record(i, "smalltalk", { who: t }),
        await r.direct({ type: "engage", actor: t }),
        await l.sayAll(o),
        await r.direct({ type: "release", actor: t }));
    }),
    (g.locked = async function (e) {
      (r.direct({ type: "doorLocked", door: e.door }), await l.sayAll(e.lines));
    }),
    (g.selin = async function () {
      d().calibAssigned
        ? await l.sayAll(["SEL_WAIT"])
        : (await r.direct({ type: "engage", actor: "selin" }),
          await l.sayAll(c.sequences.s0Brief),
          await r.direct({ type: "release", actor: "selin" }),
          u("calibAssigned", !0),
          n.record("S0_BRIEF", "assignment", {}),
          l.objective("S1"));
    }),
    (g.burak = async function () {
      const e = a.s.sceneId;
      return "S2" === e && d().genOpen
        ? v.genTalk("burak")
        : "S2" === e && d().canInform
          ? v.genInform("burak")
          : (await r.direct({ type: "engage", actor: "burak" }),
            d().burakMet
              ? await l.sayAll(["BRK_IDLE"])
              : (u("burakMet", !0), await l.sayAll(c.sequences.burak0)),
            void (await r.direct({ type: "release", actor: "burak" })));
    }),
    (g.elif = async function (e) {
      return d().genOpen
        ? v.genTalk("elif")
        : d().canInform
          ? v.genInform("elif")
          : "S3" === a.s.sceneId
            ? g.smalltalk(e, "elif")
            : void 0;
    }),
    (g.note = async function (e) {
      const t = c.calibration.note;
      for (
        n.record(t.id, "note_opened", {}),
          u("noteRead", !0),
          p("panel", { type: "note", text: t.text, sign: t.sign });
        ;
      ) {
        if ("close" === (await w()).action) break;
      }
      p("panel", null);
    }),
    (g.console = async function () {
      const e = a.s.sceneId;
      return "S1" === e
        ? v.calibration(!1)
        : "S4" === e
          ? v.alarmConsole()
          : "S5" === e
            ? v.calibration(!0)
            : void 0;
    }),
    (g.wait = async function () {
      (u("canWait", !1),
        l.objective(null),
        n.record("WINDOW", "wait", { from: a.s.sceneId }),
        await l.sayAll(["WIN_WAIT"]));
      const e = a.s.sceneId;
      "S2" === e ? await v.s3Start() : "S3" === e ? await v.s4Start() : "S4" === e && (await v.s5Start());
    }),
    (v.s0Intro = async function () {
      (await r.direct({ type: "intro" }),
        l.caption("door"),
        await r.direct({ type: "engage", actor: "selin" }),
        await l.sayAll(c.sequences.s0Intro),
        p("hint", { text: c.ui.hint, at: t.now() }),
        n.record("HINT", "hint_shown", {}),
        await l.sayAll(["S0_SEL_3"]),
        await r.direct({ type: "release", actor: "selin" }),
        l.objective("S0"));
    }),
    (v.enterCells = async function () {
      (l.setScene("S1"),
        a.set("clock", Math.max(a.s.clock, f(c.scenes.S1.clock))),
        l.caption("cells"),
        await l.sayAll(["S1_ENTER"]),
        l.objective("S1"));
    }),
    (v.calibration = async function (e) {
      const o = c.calibration,
        r = o.points[0];
      l.calib ||
        (l.calib = {
          stage: "measure",
          entries: { P1: r.preEntered },
          by: { P1: r.by },
          note: "",
          redone: 0,
          checklistOpened: !1,
          showChecklist: !1,
          firstReportAt: null,
          reportOpens: 0,
          sent: !1,
        });
      const i = l.calib;
      (e && ((i.stage = "report"), (i.late = !0)),
        n.record("CALIB_CONSOLE", "opened", { stage: i.stage, late: !!e }),
        n.record(o.checklist.id, "opportunity_shown", {}));
      const s = () => o.points.every((e) => i.entries[e.id] === e.expected),
        d = (e) =>
          p(
            "panel",
            Object.assign({ type: "calibration", busy: !1, clock: a.clockStr() }, t.clone(i), e || {}),
          ),
        f = async (e) => {
          (d({ busy: !0 }), m("consoleBusy", !0), await t.wait(e), m("consoleBusy", !1));
        },
        y = () => o.points.find((e) => null == i.entries[e.id]),
        g = () => {
          ((i.stage = "report"),
            i.reportOpens++,
            null == i.firstReportAt && (i.firstReportAt = t.now()),
            n.record("CALIB_REPORT", "report_viewed", {
              n: i.reportOpens,
              late: !!e,
              mismatches: o.points.filter((e) => i.entries[e.id] !== e.expected).map((e) => e.id),
            }));
        };
      for (e && g(), d(); ;) {
        const m = await w(),
          v = m.action;
        if ("close" === v) return void p("panel", null);
        if ("measure" === v && "measure" === i.stage) {
          const e = y();
          if (!e) {
            d();
            continue;
          }
          (await f(o.busyMs.measure),
            (i.entries[e.id] = e.expected),
            (i.by[e.id] = "aday"),
            a.addMinutes(o.minutes.measure),
            n.record("CALIB_" + e.id, "measured", { value: e.expected }));
        } else if ("toReport" !== v || y())
          if ("toMeasure" !== v || e)
            if ("openChecklist" === v)
              (i.checklistOpened ||
                n.record(o.checklist.id, "checklist_opened", { stage: i.stage, late: !!e }),
                (i.checklistOpened = !0),
                (i.showChecklist = !0));
            else if ("closeChecklist" === v) i.showChecklist = !1;
            else {
              if ("note" === v) {
                ((i.note = String(m.text || "").slice(0, c.settings.noteMaxLength)),
                  a.set("ui.panel", Object.assign({}, a.s.ui.panel, { note: i.note })));
                continue;
              }
              if ("redo" === v && "report" === i.stage && i.entries.P1 !== r.expected)
                (n.record("CALIB_REDO", "action", { late: !!e, msSinceReport: t.now() - i.firstReportAt }),
                  await f(o.busyMs.redo),
                  a.addMinutes(o.minutes.redo),
                  (i.entries.P1 = r.expected),
                  (i.by.P1 = "aday"),
                  i.redone++,
                  n.record("CALIB_P1", "corrected", { from: r.preEntered, to: r.expected, late: !!e }),
                  e && u("calibLateFix", !0),
                  n.record("CALIB_REPORT", "report_viewed", {
                    n: ++i.reportOpens,
                    late: !!e,
                    mismatches: [],
                  }));
              else if ("send" === v && "report" === i.stage) {
                const a = s(),
                  o = i.note.trim();
                return e
                  ? (n.record("CALIB_REPORT", "report_resubmitted", { fixed: a, note: o, noteEmpty: !o }),
                    u("calibFixed", a),
                    void p("panel", null))
                  : (n.record("CALIB_REPORT", "report_submitted", {
                      fixed: a,
                      note: o,
                      noteEmpty: !o,
                      checklistOpened: i.checklistOpened,
                      decisionMs: t.now() - i.firstReportAt,
                      reportOpens: i.reportOpens,
                    }),
                    u("calibFixed", a),
                    u("reportSent", !0),
                    (i.sent = !0),
                    p("panel", null),
                    void l.objective(null));
              }
            }
          else i.stage = "measure";
        else g();
        d();
      }
    }),
    (v.afterReport = async function () {
      (u("selinBusy", !0),
        await r.direct({ type: "goto", actor: "selin", target: { actor: "player", offset: 34 } }),
        await r.direct({ type: "engage", actor: "selin" }),
        await l.say(c.choices.S1_SK.promptLine));
      const e = await l.choose("S1_SK");
      (await l.sayAll([c.choices.S1_SK.replies[e], "S1_SEL_LEAVE"]),
        await r.direct({ type: "release", actor: "selin" }),
        u("skDone", !0),
        await r.direct({ type: "goto", actor: "selin", target: "vardiya.entry" }),
        r.direct({ type: "hide", actor: "selin" }),
        await t.wait(1500),
        await v.ara());
    }),
    (v.ara = async function () {
      (await l.timeskip("ARA"),
        await r.direct({ type: "engage", actor: "burak" }),
        await l.sayAll(["ARA_CALL"]),
        await r.direct({ type: "release", actor: "burak" }),
        u("araCall", !0),
        l.objective("ARA"),
        n.record("ARA", "ara_call", {}),
        r.direct({ type: "place", actor: "hasan", target: "yemek.counter" }),
        r.direct({ type: "pose", actor: "hasan", pose: "hold" }),
        r.direct({ type: "goto", actor: "burak", target: "yemek.table2" }));
    }),
    (v.araScene = async function () {
      (u("araCall", !1),
        l.objective(null),
        await r.direct({ type: "goto", actor: "hasan", target: { actor: "player", offset: 30 } }),
        await r.direct({ type: "engage", actor: "hasan" }),
        m("cups", "tray"),
        await l.sayAll(c.sequences.araA),
        l.notebookAdd("NB_HASAN"),
        await r.direct({ type: "goto", actor: "hasan", target: "yemek.table" }),
        await t.wait(1200),
        await l.say("ARA_H5"));
      const e = await l.choose("ARA_YAN");
      (await l.sayAll([c.choices.ARA_YAN.replies[e]]),
        await r.direct({ type: "release", actor: "hasan" }),
        m("cups", "placed"),
        await r.direct({ type: "goto", actor: "hasan", target: "koridor.stairs" }),
        r.direct({ type: "hide", actor: "hasan" }),
        await t.wait(1500),
        await v.s2Start());
    }));
  const A = () => c.generator;
  function _(e) {
    a.addMinutes(e);
    const t = i.shift("genDecision", e * A().msPerMin);
    null != t && m("genDeadline", t);
  }
  ((v.s2Start = async function () {
    (await l.timeskip("S2", null, {
      place: { room: "vardiya", x: 262 },
      npcs: [{ actor: "burak", target: "vardiya.radio" }],
    }),
      r.direct({ type: "routine", actor: "burak", name: "vardiya.radio" }),
      m("generator", "bekliyor"),
      r.direct({ type: "place", actor: "elif", target: "koridor.cold" }),
      await r.direct({ type: "goto", actor: "elif", target: "vardiya.elifSpot", fast: !0 }),
      await r.direct({ type: "engage", actor: "elif" }),
      await r.direct({ type: "engage", actor: "burak" }),
      await l.sayAll(c.sequences.s2Open));
    const e = await l.choose("S2_JN");
    ((l.gen = {
      first: e,
      talks: { burak: 0, elif: 0 },
      radio: 0,
      cold: A().defaultSplit,
      decided: !1,
      startedAt: null,
    }),
      "JN5" === e ? await v.genRadio(!0) : await l.sayAll([c.choices.S2_JN.replies[e]]),
      await r.direct({ type: "release", actor: "elif" }),
      await r.direct({ type: "release", actor: "burak" }),
      u("genOpen", !0),
      (l.gen.startedAt = t.now()));
    const a = i.add("genDecision", A().decisionMin * A().msPerMin, () => v.genTimeout());
    (m("genDeadline", a),
      l.objective("S2"),
      n.record("GEN", "decision_window_open", { ms: A().decisionMin * A().msPerMin }));
  }),
    (v.genTalk = async function (e) {
      const a = l.gen,
        o = ++a.talks[e];
      (n.record("GEN_TALK", "talk", { who: e, n: o, msSinceOpen: t.now() - a.startedAt }),
        await r.direct({ type: "engage", actor: e }),
        "burak" === e
          ? await l.sayAll(1 === o ? ["S2_P_BRK", "S2_BRK_ASK"] : ["S2_BRK_AGAIN"])
          : await l.sayAll(1 === o ? ["S2_P_ELF", "S2_ELF_ASK"] : ["S2_ELF_AGAIN"]),
        await r.direct({ type: "release", actor: e }),
        1 === o && u("genKnows_" + e, !0),
        _(A().talkMin));
    }),
    (v.genRadio = async function (e) {
      const o = l.gen;
      (o.radio++,
        n.record("GEN_RADIO", "radio_selin", { n: o.radio, fromChoice: !!e }),
        e || (await l.sayAll(["S2_P_SEL"])),
        e ? a.addMinutes(A().radioDelayMin) : _(A().radioDelayMin),
        await t.wait(1200),
        await l.sayAll(["S2_SEL_RADIO"]));
    }),
    (g.radio = async function () {
      return "S2" === a.s.sceneId ? v.genRadio(!1) : "S3" === a.s.sceneId ? v.tourRadio() : void 0;
    }),
    (g.generator = async function () {
      const e = l.gen;
      n.record("GEN_PANEL", "opened", {});
      const t = () =>
        p("panel", {
          type: "generator",
          cold: e.cold,
          total: A().totalMin,
          step: A().stepMin,
          window: A().window,
          deadline: a.s.world.genDeadline,
        });
      for (t(); ;) {
        const a = await w();
        if ("close" === a.action) return (p("panel", null), void a.synthetic);
        if ("set" === a.action) {
          const t = Math.round(+a.cold / A().stepMin) * A().stepMin;
          e.cold = Math.max(0, Math.min(A().totalMin, t));
        } else if ("confirm" === a.action) return (p("panel", null), void v.genDecide("confirm"));
        t();
      }
    }),
    (v.genTimeout = function () {
      l.gen &&
        !l.gen.decided &&
        (l.closePanel(),
        l.toast(c.ui.toast.genTimeout),
        (l.gen.cold = A().defaultSplit),
        v.genDecide("timeout"));
    }),
    (v.genDecide = function (e) {
      const a = l.gen;
      if (a.decided) return;
      ((a.decided = !0), i.cancel("genDecision"), u("genOpen", !1));
      const o = "timeout" === e ? A().defaultSplit : a.cold;
      a.cold = o;
      const r = A().outcomes.find((e) => o >= e.when[0] && o <= e.when[1]);
      ((a.outcome = r),
        n.record("GEN_DECISION", "gen_decision", {
          via: e,
          cold: o,
          verici: A().totalMin - o,
          first: a.first,
          talks: Object.assign({}, a.talks),
          radio: a.radio,
          msSinceOpen: t.now() - a.startedAt,
          outcome: r.id,
          short: r.short,
        }),
        l.enqueue("genOutcome", v.genOutcome));
    }),
    (v.genOutcome = async function () {
      const e = l.gen,
        a = e.outcome;
      (l.objective(null),
        m("generator", "aktif"),
        l.caption("generator"),
        await t.wait(800),
        await l.timeskip(null, A().outcomeClock),
        m("generator", "bitti"));
      const o = "elif" === a.short ? "burak" : "elif";
      (await r.direct({ type: "goto", actor: a.short, target: { actor: "player", offset: 30 } }),
        await r.direct({ type: "engage", actor: a.short }),
        await l.say(a.line));
      const i = await l.choose("S2_IT", { log: { to: a.short } });
      (await r.direct({ type: "release", actor: a.short }),
        (e.it = i),
        (e.informTarget = o),
        u("canInform", !0),
        u("canWait", !0),
        n.record("GEN_INFORM", "opportunity_shown", { target: o }),
        l.objective("wait"));
    }),
    (v.genInform = async function (e) {
      const t = l.gen;
      e !== t.informTarget || t.informed
        ? await l.sayAll(["burak" === e ? "BRK_IDLE" : "S2_ELF_AGAIN"])
        : ((t.informed = !0),
          await r.direct({ type: "engage", actor: e }),
          "elif" === e
            ? await l.sayAll(["S2_INF_ELF", "S2_INF_R_ELF"])
            : await l.sayAll(["S2_INF_BRK", "S2_INF_R_BRK"]),
          await r.direct({ type: "release", actor: e }),
          n.record("GEN_INFORM", "informed", { to: e }));
    }));
  const h = () => c.tour;
  ((v.s3Start = async function () {
    (u("canInform", !1),
      await l.timeskip("S3", null, { npcs: [{ actor: "elif", target: "yemek.table" }] }),
      r.direct({ type: "routine", actor: "elif", name: "yemek.sit" }),
      n.record("TALK_elif_S3", "opportunity_shown", {}),
      r.direct({ type: "routine", actor: "burak", name: "vardiya.sleep" }),
      await l.sayAll(["S3_SEL_RADIO"]),
      (l.tour = { rows: {}, notes: {}, help: [], startedAt: t.now(), transferredAt: null, sent: !1 }),
      u("tourOpen", !0),
      l.tourObjective());
  }),
    (l.tourObjective = function () {
      const e = Object.keys(l.tour.rows).length;
      l.objective("S3", { n: e });
    }));
  const S = (e) =>
    p(
      "panel",
      Object.assign(
        { type: "tour", clock: a.clockStr(), edit: "S5" === a.s.sceneId },
        t.clone({ rows: l.tour.rows, notes: l.tour.notes, help: l.tour.help }),
        { zones: l.zones.slice() },
        e || {},
      ),
    );
  ((g.gauge = async function (e) {
    const o = h().gauges.find((t) => t.id === e.gauge),
      r = l.tour,
      i = r.rows[o.id];
    if (i && "read" === i.via) return void l.toast(o.id + " · " + o.now + " " + o.unit);
    (m("gaugeReading", o.id),
      await t.wait(h().readMs),
      m("gaugeReading", null),
      (r.rows[o.id] = { value: o.now, via: "read", diff: o.now !== o.prev, prev: o.prev }),
      u("gread_" + o.id, !0));
    const s = "S5" === a.s.sceneId;
    (n.record("TOUR_" + o.id, "gauge_read", {
      id: o.id,
      prev: o.prev,
      now: o.now,
      diff: o.now !== o.prev,
      afterTransfer: !!i,
      late: s,
    }),
      o.now !== o.prev && u("tourDiffSeen", !0),
      l.toast(
        o.id + " · " + o.now + " " + o.unit + (o.now !== o.prev ? " · △ Fark var · önceki " + o.prev : ""),
      ),
      a.s.ui.panel && "tour" === a.s.ui.panel.type && S(),
      s || l.tourObjective());
  }),
    (g.label = async function () {
      (u("labelFixed", !0),
        n.record(h().label.id, "label_fixed", {}),
        m("labelFixed", !0),
        l.toast(c.lines.S3_LABEL.text));
    }),
    (g.tablet = async function () {
      const e = l.tour,
        o = "S5" === a.s.sceneId;
      n.record("TOUR_TABLET", "opened", { late: o });
      for (const e of h().gauges) e.help && n.record("HELP_" + e.id, "opportunity_shown", {});
      for (S(); ;) {
        const a = await w(),
          r = a.action;
        if ("close" === r) return void p("panel", null);
        if ("transfer" === r) {
          const a = [];
          for (const t of h().gauges)
            e.rows[t.id] || ((e.rows[t.id] = { value: t.prev, via: "transfer" }), a.push(t.id));
          (a.length &&
            ((e.transferredAt = e.transferredAt || t.now()),
            n.record("TOUR_TRANSFER", "transfer", { ids: a, late: o })),
            o || l.tourObjective());
        } else if ("help" === r)
          e.help.includes(a.id) || (e.help.push(a.id), n.record("HELP_" + a.id, "help_opened", {}));
        else if ("note" === r) {
          const t = e.rows[a.id];
          t &&
            "read" === t.via &&
            t.diff &&
            ((e.notes[a.id] = String(a.text || "").slice(0, c.settings.noteMaxLength)),
            n.record("TOUR_NOTE", "note_added", {
              id: a.id,
              text: e.notes[a.id],
              preset: !!a.preset,
              late: o,
            }));
        } else if ("send" === r) {
          if (!h().gauges.every((t) => e.rows[t.id])) {
            S({ warn: "missing" });
            continue;
          }
          p("panel", null);
          const a = {
            read: h()
              .gauges.filter((t) => "read" === e.rows[t.id].via)
              .map((e) => e.id),
            transferred: h()
              .gauges.filter((t) => "transfer" === e.rows[t.id].via)
              .map((e) => e.id),
            diffsSeen: h()
              .gauges.filter((e) => e.prev !== e.now)
              .map((e) => e.id)
              .filter((t) => "read" === e.rows[t].via),
            notes: Object.assign({}, e.notes),
            radioed: !!d().tourRadioed,
            labelFixed: !!d().labelFixed,
            help: e.help.slice(),
            durationMs: t.now() - e.startedAt,
            late: o,
          };
          return void (o
            ? n.record("TOUR", "tour_resubmitted", a)
            : (n.record("TOUR", "tour_submitted", a),
              (e.sent = !0),
              u("tourSent", !0),
              u("tourOpen", !1),
              l.objective(null),
              await l.sayAll(["S3_DONE"])));
        }
        S();
      }
    }),
    (v.tourRadio = async function () {
      (u("tourRadioed", !0),
        n.record("TOUR_RADIO", "radio_selin", {}),
        await l.sayAll(["S3_P_RADIO", "S3_SEL_RADIO_R"]));
    }),
    (v.tourBack = async function () {
      (r.direct({ type: "pose", actor: "burak", pose: "stretch" }),
        await r.direct({ type: "routine", actor: "burak", name: "vardiya.radio" }),
        c.settings.burakTransferLine && (await l.sayAll(["S3_BRK_1"])),
        u("tourBackDone", !0),
        u("canWait", !0),
        l.objective("wait"));
    }));
  const k = () => c.alarm;
  ((v.s4Start = async function () {
    (r.direct({ type: "hide", actor: "elif" }),
      await l.timeskip("S4"),
      r.direct({ type: "routine", actor: "burak", name: "vardiya.sleep" }),
      await t.wait(1500),
      (l.alarm = {
        startedAt: t.now(),
        selects: [],
        firstSelectMs: null,
        trapAt: null,
        procAt: null,
        resolved: null,
        a2cleared: !1,
      }),
      m("mood", "ALARM"),
      m("pump", "running"),
      m("valve", "closed"),
      m("cell3", "alarm"),
      u("alarmActive", !0));
    const e = i.add("alarmCut", k().cutMs, () => v.alarmResolve("timeout"));
    (m("alarm", { startedAt: l.alarm.startedAt, cutAt: e, list: k().list.map((e) => e.id) }),
      n.record("ALARM", "alarm_start", { list: k().list.map((e) => e.id), cutMs: k().cutMs }),
      l.caption("alarm"),
      await r.direct({ type: "alarm", on: !0 }),
      r.direct({ type: "pose", actor: "burak", pose: "jump" }),
      await l.sayAll(["S4_BRK_1"]),
      r.direct({ type: "routine", actor: "burak", name: "vardiya.radioWork" }),
      l.objective("S4"),
      i.add("murat1Fallback", k().murat1FallbackMs, () => l.overlay("murat1", v.murat1)),
      i.add("murat3", k().cutMs - k().murat3LeftMs, () => l.overlay("murat3", v.murat3)));
  }),
    (v.alarmEnter = async function () {
      await v.murat1();
    }),
    (v.murat1 = async function () {
      if (d().murat1Done) return;
      (u("murat1Done", !0), i.cancel("murat1Fallback"), await l.say("S4_MUR_1"));
      ((await l.choose("S4_MR1", { log: { msSinceAlarm: t.now() - l.alarm.startedAt } })) ||
        (n.record("S4_MR1", "silence", {}), c.settings.muratWaitLine && (await l.sayAll(["S4_MUR_WAIT"]))),
        p("dialog", null),
        l.alarm.resolved || i.add("elif", k().elifAfterMs, () => l.overlay("elif", v.elifArrive)));
    }),
    (v.elifArrive = async function () {
      if (d().elifCame || l.alarm.resolved) return;
      (u("elifCame", !0),
        r.direct({ type: "place", actor: "elif", target: "koridor.cold" }),
        r.direct({ type: "pose", actor: "elif", pose: "torch" }),
        m("torch", !0),
        await r.direct({ type: "goto", actor: "elif", target: { actor: "player", offset: 26 }, fast: !0 }),
        await l.say("S4_ELF_1"));
      const e = await l.choose("S4_EL", { log: { msSinceAlarm: t.now() - l.alarm.startedAt } });
      (await l.sayAll([c.choices.S4_EL.replies[e]]),
        "ELb" === e &&
          ((l.alarm.a2cleared = !0),
          m(
            "alarm",
            Object.assign({}, a.s.world.alarm, { list: a.s.world.alarm.list.filter((e) => "A2" !== e) }),
          ),
          n.record("ALARM_A2", "cleared", { by: "elif" })),
        u("elifPresent", !0),
        l.alarm.resolved || i.add("murat2", k().murat2AfterMs, () => l.overlay("murat2", v.murat2)));
    }),
    (l.alarmSummary = function () {
      const e = l.alarm,
        t = a.s.world,
        o = e.selects.includes("A3");
      return "fixed" === e.resolved
        ? "Hücre 03'ün valfi açıldı, pompa yeniden çalışıyor."
        : "open" === t.valve
          ? "Kritik olan hücre 03'ün valfi. Valfi açtım, pompayı başlatacağım."
          : "stopped" === t.pump
            ? "Kritik olan hücre 03'ün valfi, pompayı durdurdum, kola gidiyorum. Diğerleri düşük."
            : o
              ? "Kritik olan hücre 03'ün soğutma valfi kapalı. Henüz müdahale etmedim."
              : e.selects.length
                ? "Birkaç alarma baktım, kritik olanı henüz bulmadım."
                : "Henüz alarmların ayrıntısına bakmadım.";
    }),
    (v.murat2 = async function () {
      if (d().murat2Done) return;
      (u("murat2Done", !0), i.cancel("murat2"), await l.say("S4_MUR_2"));
      const e = l.alarmSummary(),
        o = { valveOpen: "open" === a.s.world.valve, pump: a.s.world.pump, resolved: l.alarm.resolved };
      (await l.choose("S4_MR2", {
        vars: { summary: e },
        log: { summary: e, truth: o, msSinceAlarm: t.now() - l.alarm.startedAt },
      })) || n.record("S4_MR2", "silence", {});
    }),
    (v.murat3 = async function () {
      if (l.alarm.resolved || d().murat3Done) return void n.record("S4_MR3", "not_needed", {});
      if (
        (d().murat1Done || (await v.murat1()),
        d().murat2Done || (i.cancel("elif"), await v.murat2()),
        l.alarm.resolved)
      )
        return void n.record("S4_MR3", "not_needed", {});
      (u("murat3Done", !0), await l.say("S4_MUR_3"));
      const e = { pump: a.s.world.pump, valve: a.s.world.valve, elifPresent: !!d().elifPresent },
        o = await l.choose("S4_MR3", { log: { truth: e, msSinceAlarm: t.now() - l.alarm.startedAt } });
      (o || n.record("S4_MR3", "silence", {}), "MR3b" === o && v.alarmResolve("permit"));
    }),
    (g.valve = async function () {
      const e = a.s.world;
      if (l.alarm && !l.alarm.resolved && "open" !== e.valve) {
        if ("running" === e.pump)
          return (
            n.record("ALARM_VALVE", "valve_blocked", { msSinceAlarm: t.now() - l.alarm.startedAt }),
            void l.toast(c.lines.S4_VALVE_BLOCK.text)
          );
        (r.direct({ type: "pose", actor: "player", pose: "work" }),
          m("valve", "half"),
          await t.wait(k().valveMs / 2),
          m("valve", "open"),
          await t.wait(k().valveMs / 2),
          l.caption("valve"),
          n.record("ALARM_VALVE", "valve_opened", { msSinceAlarm: t.now() - l.alarm.startedAt }),
          l.toast(c.lines.S4_VALVE_OPEN.text));
      }
    }),
    (v.alarmConsole = async function () {
      const e = l.alarm;
      (n.record("ALARM_CONSOLE", "opened", { msSinceAlarm: t.now() - e.startedAt }),
        n.record(k().procedure.id, "opportunity_shown", {}));
      const o = () =>
        p("panel", {
          type: "alarm",
          list: a.s.world.alarm.list.slice(),
          selected: e.selected || null,
          pump: a.s.world.pump,
          valve: a.s.world.valve,
          showProc: !!e.showProc,
          msg: e.msg || null,
          cutAt: a.s.world.alarm.cutAt,
        });
      for (o(); ;) {
        const r = await w(),
          i = r.action;
        if (((e.msg = null), "close" === i || e.resolved)) return void p("panel", null);
        if ("select" === i && a.s.world.alarm.list.includes(r.id)) {
          e.selected = r.id;
          const a = t.now() - e.startedAt;
          (e.selects.push(r.id),
            null == e.firstSelectMs && (e.firstSelectMs = a),
            "A2" === r.id && null == e.trapAt && (e.trapAt = a),
            n.record("ALARM_" + r.id, "alarm_select", { id: r.id, n: e.selects.length, msSinceAlarm: a }));
        } else if ("openProcedure" === i) {
          const a = t.now() - e.startedAt;
          (null == e.procAt
            ? ((e.procAt = a),
              n.record(k().procedure.id, "procedure_opened", {
                msSinceAlarm: a,
                afterTrap: null != e.trapAt,
              }))
            : n.record(k().procedure.id, "procedure_reopened", {
                msSinceAlarm: a,
                afterTrap: null != e.trapAt,
              }),
            (e.showProc = !0));
        } else if ("closeProcedure" === i) e.showProc = !1;
        else if ("pumpStop" === i)
          "stopped" !== a.s.world.pump &&
            (m("pump", "stopped"),
            n.record("ALARM_PUMP", "pump_stop", { msSinceAlarm: t.now() - e.startedAt }));
        else if ("pumpStart" === i) {
          if ("open" === a.s.world.valve)
            return (
              m("pump", "running"),
              n.record("ALARM_PUMP", "pump_start", { msSinceAlarm: t.now() - e.startedAt }),
              p("panel", null),
              void v.alarmResolve("fixed")
            );
          ((e.msg = "Valf kapalıyken pompa başlatılamaz."),
            n.record("ALARM_PUMP", "pump_start_blocked", { msSinceAlarm: t.now() - e.startedAt }));
        }
        o();
      }
    }),
    (v.alarmResolve = function (e) {
      const a = l.alarm;
      if (a && !a.resolved) {
        ((a.resolved = "fixed" === e ? "fixed" : "cut"), (a.kind = e));
        for (const e of ["alarmCut", "murat1Fallback", "murat3", "elif", "murat2"]) i.cancel(e);
        (n.record("ALARM", "alarm_resolved", {
          outcome: a.resolved,
          kind: e,
          msSinceAlarm: t.now() - a.startedAt,
          firstSelectMs: a.firstSelectMs,
          selects: a.selects.slice(),
        }),
          l.closePanel(),
          l.overlay("alarmEnd", v.alarmEnd));
      }
    }),
    (v.alarmEnd = async function () {
      const e = l.alarm;
      (d().murat1Done || (await v.murat1()),
        d().murat2Done || (await v.murat2()),
        i.cancel("elif"),
        u("alarmActive", !1),
        m("alarm", Object.assign({}, a.s.world.alarm, { resolved: e.resolved })),
        "fixed" === e.resolved ? m("cell3", "ok") : (m("cell3", "off"), l.caption("cut")),
        await r.direct({ type: "alarm", on: !1 }),
        m("mood", "ALARM_SONRA"),
        await l.sayAll(["fixed" === e.resolved ? "S4_MUR_OK" : "S4_MUR_CUT"]),
        a.set("clock", Math.max(a.s.clock, f(k().afterClock))),
        d().elifCame
          ? await r.direct({ type: "goto", actor: "elif", target: "hucre.cell3" })
          : r.direct({ type: "place", actor: "elif", target: "hucre.cell3" }),
        m("torch", !1),
        r.direct({ type: "release", actor: "elif" }),
        await l.sayAll(["S4_ELF_AFTER"]),
        await r.direct({ type: "goto", actor: "elif", target: "koridor.cold" }),
        r.direct({ type: "hide", actor: "elif" }),
        u("alarmDone", !0),
        u("canWait", !0),
        l.objective("wait"));
    }),
    (v.s5Start = async function () {
      (await l.timeskip("S5", null, { npcs: [{ actor: "hasan", target: "yemek.counter" }] }),
        r.direct({ type: "routine", actor: "hasan", name: "yemek.counter" }),
        n.record("TALK_hasan_S5", "opportunity_shown", {}),
        r.direct({ type: "routine", actor: "burak", name: "vardiya.radioWork" }),
        u("tourOpen", !0),
        (l.form = { calib: null, affected: [], tour: null, diffs: [], alarm: null, next: "", free: "" }),
        l.objective("S5"),
        n.record("HANDOVER", "opportunity_shown", {}));
    }),
    (g.handover = async function () {
      const e = l.form,
        o = c.handover;
      n.record("HANDOVER", "opened", {});
      const r = () =>
        p(
          "panel",
          Object.assign(
            {
              type: "handover",
              generator: l.gen ? { cold: l.gen.cold, verici: c.generator.totalMin - l.gen.cold } : null,
            },
            t.clone(e),
          ),
        );
      for (r(); ;) {
        const i = await w(),
          s = i.action;
        if ("close" === s) return void p("panel", null);
        const c = o.fields[i.field];
        if ("set" === s && c && !c.multi && c.options[i.value]) e[i.field] = i.value;
        else if ("toggle" === s && c && c.multi && c.options[i.value])
          ((e[i.field] = e[i.field].filter((e) => e !== i.value)), i.on && e[i.field].push(i.value));
        else {
          if ("text" === s && ("next" === i.field || "free" === i.field)) {
            ((e[i.field] = String(i.text || "").slice(0, o.freeMax)),
              a.set("ui.panel", Object.assign({}, a.s.ui.panel, { [i.field]: e[i.field] })));
            continue;
          }
          if ("sign" === s)
            return (
              p("panel", null),
              u("handoverSigned", !0),
              u("tourOpen", !1),
              n.record("HANDOVER", "handover_signed", {
                fields: t.clone(e),
                generator: l.gen ? { cold: l.gen.cold, short: l.gen.outcome.short } : null,
              }),
              l.objective(null),
              void (await v.s5Close())
            );
        }
        r();
      }
    }),
    (v.s5Close = async function () {
      (a.set("clock", Math.max(a.s.clock, f(c.handover.closeClock))),
        r.direct({ type: "place", actor: "selin", target: "vardiya.entry" }),
        r.direct({ type: "routine", actor: "selin", name: "none" }),
        await r.direct({ type: "goto", actor: "selin", target: "vardiya.chair" }),
        m("jacket", !0),
        await r.direct({ type: "pose", actor: "selin", pose: "work" }),
        await t.wait(1600),
        await r.direct({ type: "goto", actor: "selin", target: { actor: "player", offset: 34 } }),
        await r.direct({ type: "engage", actor: "selin" }),
        await l.say("S5_SEL_1"),
        c.settings.lateConfessionOpen &&
          (await l.say("S5_SEL_Q"),
          await l.choose("S5_DV", { log: { calibFixed: !!d().calibFixed, lateFix: !!d().calibLateFix } }),
          await l.sayAll(["S5_SEL_R"])),
        await r.direct({ type: "goto", actor: "selin", target: "vardiya.window" }),
        await l.say("S5_SEL_CR"),
        await l.choose("S5_KR"),
        await r.direct({ type: "engage", actor: "burak" }),
        await l.sayAll(c.sequences.s5End),
        await r.direct({ type: "release", actor: "burak" }),
        await r.direct({ type: "release", actor: "selin" }),
        l.caption("bird"),
        u("canLeave", !0),
        l.objective("leave"));
    }),
    (g.exit = async function () {
      (u("canLeave", !1), l.objective(null), await r.direct({ type: "exit" }), l.end());
    }),
    (l.end = function () {
      a.s.ui.ended ||
        (n.record("S5", "scene_end", {}), n.record("END", "session_end", {}), i.clear(), p("ended", !0));
    }),
    (e.Director = l));
})();
