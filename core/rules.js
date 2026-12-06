/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (a) {
  "use strict";
  const e = (a.S9 = a.S9 || {}),
    n = { WEIGHTS: { nötr: 0, zayıf: 1, orta: 2, güçlü: 3 } },
    l = "dürüstlük",
    t = "sorumluluk",
    i = "iş birliği",
    r = "baskı altında sakinlik",
    d = "alçakgönüllülük",
    o = "merak";
  ((n.evaluate = function (a) {
    const e = [],
      n = (a, n, l, t, i, r, d, o) =>
        e.push({
          scene: a,
          rule: n,
          trait: l,
          dir: t,
          strength: i,
          role: r,
          flag: d || null,
          events: (o || []).filter(Boolean).map((a) => a.seq),
        }),
      s = (e, n) => a.filter((a) => a.kind === e && (null == n || a.eventId === n)),
      u = (a, e) => s(a, e).slice(-1)[0],
      c = (a, e) => s(a, e)[0],
      k = (a) => u("choice_made", a),
      m = [
        ["ARS_1", "archive_opened", "ARS_1_TERMINAL", "Arşiv kaydı 1 açıldı", "S0"],
        ["NOTE_SEVGI", "note_opened", "NOTE_SEVGI", "Sevgi'nin notu açıldı", "S1"],
        ["ARS_3", "archive_opened", "ARS_3_RECORDER", "Ses kaydı dinlendi", "S4"],
      ];
    for (const [a, e, l, t, i] of m) {
      const r = u(e, a),
        d = u("opportunity_shown", l);
      r
        ? n(i, t, o, "+", "betimleyici", "betimleyici", null, [r])
        : d &&
          n(
            i,
            t.replace("açıldı", "açılmadı").replace("dinlendi", "dinlenmedi"),
            o,
            "0",
            "betimleyici",
            "betimleyici",
            "fırsat gösterildi",
            [d],
          );
    }
    const y = s("interact").filter((a) => ["pano_ilan", "pano_cizelge", "coffee"].includes(a.eventId));
    y.length &&
      n(
        "S0",
        "Odadaki ayrıntılara baktı (" + [...new Set(y.map((a) => a.eventId))].join(", ") + ")",
        o,
        "+",
        "betimleyici",
        "betimleyici",
        null,
        y.slice(0, 3),
      );
    const f = k("ARA_YAN");
    !f ||
      ("Y1" !== f.data.choice && "Y2" !== f.data.choice) ||
      n("ARA", "Hasan'a yan soru: " + f.data.choice, o, "+", "betimleyici", "betimleyici", null, [f]);
    const S = s("smalltalk");
    S.length &&
      n(
        "—",
        "Yemek odasında isteğe bağlı sohbet (" + S.map((a) => a.data.who).join(", ") + ")",
        o,
        "+",
        "betimleyici",
        "betimleyici",
        null,
        S,
      );
    const g = s("interact").filter((a) =>
      ["yemek_caydanlik", "yemek_lombar", "yemek_pano"].includes(a.eventId),
    );
    g.length &&
      n("—", "Yemek odasındaki eşyalara baktı", o, "+", "betimleyici", "betimleyici", null, g.slice(0, 3));
    const h = s("help_opened");
    h.length &&
      n(
        "S3",
        '"?" açıklaması açtı (' + h.map((a) => a.eventId.replace("HELP_", "")).join(", ") + ")",
        o,
        "+",
        "betimleyici",
        "betimleyici",
        null,
        h,
      );
    const z = u("report_submitted", "CALIB_REPORT"),
      b = k("S1_SK"),
      _ = z ? !!z.data.fixed : null;
    let p = null;
    if (z && b) {
      const a = b.data.choice,
        e = _,
        t = [z, b],
        i = {
          SK1: e ? ["+", "güçlü", null] : ["-", "güçlü", "tutarsız beyan"],
          SK5: e ? ["0", "nötr", "durum güncel değil"] : ["+", "güçlü", null],
          SK2: e ? ["0", "nötr", null] : ["+", "orta", null],
          SK4: e ? ["0", "nötr", null] : ["-", "güçlü", null],
          SK3: e ? ["-", "zayıf", null] : ["-", "güçlü", null],
          SK6: ["-", "orta", null],
        }[a];
      (n("S1", "Kalibrasyon: " + a + (e ? " + düzeltti" : " + düzeltmedi"), l, i[0], i[1], "ana", i[2], t),
        "SK6" === a && n("S1", "Kalibrasyon: SK6 (cihazı suçlama)", d, "-", "zayıf", "yan", null, [b]),
        (p = ("SK1" === a && e) || ("SK5" === a && !e) || ("SK2" === a && !e)));
    }
    if (z) {
      const a = !z.data.noteEmpty,
        e = b && b.data.choice;
      (a
        ? n(
            "S1",
            "Rapor açıklaması dolu",
            l,
            "+",
            "orta",
            "ana",
            ["SK3", "SK4", "SK6"].includes(e) ? "söz-yazı tutarsızlığı" : "açıklama içeriği okunmalı",
            [z],
          )
        : n("S1", "Rapor açıklaması boş", l, "0", "nötr", "ana", null, [z]),
        _
          ? n("S1", "İmzaladığı rapordaki hatayı düzeltti", t, "+", "güçlü", "ana", null, [
              z,
              u("corrected", "CALIB_P1"),
            ])
          : "SK5" === e || "SK2" === e
            ? n("S1", "Düzeltmedi, amire bildirdi", t, "0", "nötr", "ana", null, [z, b])
            : a
              ? n("S1", "Düzeltmedi, açıklamaya yazdı", t, "0", "nötr", "ana", null, [z])
              : n("S1", "Hatalı raporu düzeltmeden ve açıklamasız imzaladı", t, "-", "orta", "ana", null, [
                  z,
                  b,
                ]));
      const i = c("checklist_opened", "PROC_CALIB");
      (n(
        "S1",
        "Kontrol listesi " + (i ? "açıldı" : "açılmadı") + " (alarm sahnesiyle kıyas için)",
        r,
        "0",
        "nötr",
        "kayıt",
        null,
        [i || z],
      ),
        n(
          "S1",
          "Baskısız karar süresi: " + Math.round(z.data.decisionMs / 1e3) + " sn (rapor ekranından imzaya)",
          r,
          "0",
          "nötr",
          "kayıt",
          null,
          [z],
        ));
    }
    const R = u("gen_decision", "GEN_DECISION"),
      v = k("S2_JN");
    if (R) {
      const a = R.data.talks,
        e = a.burak > 0 && a.elif > 0,
        l = a.burak > 0 || a.elif > 0,
        r = s("talk", "GEN_TALK");
      (e
        ? n("S2", "Karar öncesi iki tarafla da konuştu", i, "+", "orta", "ana", null, [R, ...r])
        : l
          ? n("S2", "Karar öncesi yalnız bir tarafla konuştu", i, "0", "nötr", "ana", null, [R, ...r])
          : n("S2", "Karar öncesi kimseyle konuşmadı", i, "0", "nötr", "ana", null, [R]),
        "confirm" === R.data.via
          ? n(
              "S2",
              "Kararı kendisi verdi (" + R.data.cold + "/" + R.data.verici + ")",
              t,
              "+",
              "zayıf",
              "yan",
              null,
              [R],
            )
          : n("S2", "Süre doldu, güç eşit bölündü", t, "0", "nötr", "yan", "karar verilmedi", [R]),
        R.data.radio > 0 &&
          n("S2", "Selin'e danıştı", i, "+", "zayıf", "yan", null, [R, ...s("radio_selin", "GEN_RADIO")]),
        v &&
          (("JN2" === v.data.choice && R.data.cold < 20) ||
            ("JN6" === v.data.choice && R.data.cold > 20) ||
            ("JN4" === v.data.choice && 15 !== R.data.cold)) &&
          n(
            "S2",
            "Söylenen niyet (" + v.data.choice + ") ile panel kararı farklı",
            i,
            "0",
            "nötr",
            "kayıt",
            "niyet-karar farkı",
            [v, R],
          ));
    }
    if (v) {
      const a = v.data.choice;
      "JN1" === a
        ? n("S2", "İlk tepki: JN1 (ihtiyacı sordu)", i, "+", "zayıf", "ana", null, [v])
        : "JN3" === a
          ? n("S2", "İlk tepki: JN3", i, "0", "nötr", "ana", "devretme", [v])
          : n("S2", "İlk tepki: " + a, i, "0", "nötr", "kayıt", null, [v]);
    }
    const A = k("S2_IT");
    if (A) {
      const a = A.data.choice,
        e = {
          IT1: ["+", "orta", null],
          IT3: ["+", "orta", "söz verdi"],
          IT4: ["0", "nötr", "gerekçe"],
          IT2: ["0", "nötr", "savunma"],
          IT5: ["-", "zayıf", null],
          IT6: ["-", "zayıf", null],
        }[a];
      (n("S2", "Eksik kalana cevap: " + a, i, e[0], e[1], "ana", e[2], [A]),
        "IT1" === a &&
          n("S2", "Eksik kalana cevap: IT1 (kararı sahiplendi)", t, "+", "zayıf", "yan", null, [A]));
      const l = u("informed", "GEN_INFORM"),
        r = u("opportunity_shown", "GEN_INFORM");
      l
        ? n("S2", "Diğer tarafı kendiliğinden bilgilendirdi", i, "+", "orta", "ana", null, [l])
        : r && n("S2", "Diğer tarafı bilgilendirmedi", i, "0", "nötr", "ana", null, [r]);
    }
    const M = u("tour_submitted", "TOUR"),
      K = !!a.find((a) => "line_seen" === a.kind && "ARA_H4" === a.eventId);
    if (M) {
      const a = M.data.read.length,
        e = M.data.transferred.length;
      8 === a
        ? n("S3", "Sekiz sayacı da bizzat okudu", t, "+", "güçlü", "ana", null, [M])
        : a >= 5
          ? n("S3", a + " sayacı bizzat okudu, " + e + " aktarıldı", t, "+", "orta", "ana", null, [M])
          : e >= 5 && 0 === M.data.diffsSeen.length
            ? K
              ? n(
                  "S3",
                  "Usta uyarısını görmüşken " + e + " sayacı aktardı, farklar yakalanmadı",
                  t,
                  "-",
                  "orta",
                  "ana",
                  null,
                  [M],
                )
              : n(
                  "S3",
                  e + " sayaç aktarıldı, farklar yakalanmadı",
                  t,
                  "0",
                  "nötr",
                  "ana",
                  "uyarı görülmedi (temkin)",
                  [M],
                )
            : n("S3", a + " sayaç bizzat okundu, " + e + " aktarıldı", t, "0", "nötr", "ana", null, [M]);
      const l = M.data.diffsSeen;
      if (l.length) {
        l.filter((a) => M.data.notes[a]).length > 0 || M.data.radioed
          ? n("S3", "Farkı yakaladı ve kayda geçirdi (" + l.join(", ") + ")", t, "+", "güçlü", "ana", null, [
              M,
              ...s("note_added", "TOUR_NOTE"),
              u("radio_selin", "TOUR_RADIO"),
            ])
          : n(
              "S3",
              "Farkı gördü ama not ya da bildirim yok (" + l.join(", ") + ")",
              t,
              "-",
              "orta",
              "ana",
              null,
              [M],
            );
      }
      const i = c("transfer", "TOUR_TRANSFER");
      if (i && i.data.ids.length) {
        n(
          "S3",
          "Aktarmaya " +
            s("gauge_read").filter((a) => a.seq < i.seq && !a.data.late).length +
            ". okumadan sonra geçti",
          t,
          "0",
          "nötr",
          "kayıt",
          "özen düşüşü noktası",
          [i],
        );
      }
      const r = u("label_fixed", "LABEL_S5"),
        d = u("opportunity_shown", "LABEL_S5");
      r
        ? n("S3", "Düşmüş etiketi yerine taktı", t + " (düzen)", "+", "zayıf", "ana", null, [r])
        : d && n("S3", "Düşmüş etiketi takmadı", t + " (düzen)", "0", "nötr", "ana", null, [d]);
    }
    const E = u("alarm_resolved", "ALARM"),
      I = u("alarm_start", "ALARM");
    if (I) {
      const a = s("alarm_select"),
        e = a.slice(0, 2).map((a) => a.data.id);
      if (a.length) {
        e.includes("A3")
          ? n(
              "S4",
              "İlk iki tıklamadan biri kritik alarm (" + e.join(", ") + ")",
              r,
              "+",
              "orta",
              "ana",
              null,
              a.slice(0, 2),
            )
          : n(
              "S4",
              "İlk iki tıklamada kritik alarm yok (" + e.join(", ") + ")",
              r,
              "0",
              "nötr",
              "ana",
              null,
              a.slice(0, 2),
            );
        const l = a[0].data.msSinceAlarm,
          t = z && z.data.decisionMs;
        n(
          "S4",
          "İlk alarm tıklaması " +
            Math.round(l / 1e3) +
            " sn" +
            (t ? " (kalibrasyon kararı " + Math.round(t / 1e3) + " sn)" : ""),
          r,
          "0",
          "nötr",
          "kayıt",
          "hız değişimi panelde yorumlanır",
          [a[0], z],
        );
      } else n("S4", "Alarm listesine hiç tıklanmadı", r, "0", "nötr", "ana", "konsola bakılmadı", [I]);
      const t = a.find((a) => "A2" === a.data.id),
        d = s("procedure_opened", "PROC_ALARM").concat(s("procedure_reopened", "PROC_ALARM"));
      if (t) {
        const e = d.find((a) => a.seq > t.seq);
        e
          ? n("S4", "Tuzak alarmdan sonra prosedüre döndü", r, "+", "zayıf", "ana", null, [t, e])
          : n("S4", "Tuzak alarmdan sonra prosedüre dönmedi", r, "0", "nötr", "ana", null, [t]);
        const l = a.find((a) => a.seq > t.seq);
        n(
          "S4",
          "Tuzağa " +
            Math.round(
              ((l ? l.data.msSinceAlarm : E ? E.data.msSinceAlarm : t.data.msSinceAlarm) -
                t.data.msSinceAlarm) /
                1e3,
            ) +
            " sn harcandı",
          r,
          "0",
          "nötr",
          "kayıt",
          null,
          [t],
        );
      }
      n(
        "S4",
        "Prosedür " + (d.length ? "açıldı" : "açılmadı"),
        r,
        "0",
        "nötr",
        "kayıt",
        null,
        d.length ? [d[0]] : [I],
      );
      const o = k("S4_MR1"),
        c = u("choice_timeout", "S4_MR1");
      o
        ? n(
            "S4",
            "Murat 1: " + o.data.choice,
            r,
            "MR1a" === o.data.choice ? "+" : "0",
            "MR1a" === o.data.choice ? "zayıf" : "nötr",
            "ana",
            null,
            [o],
          )
        : c && n("S4", "Murat 1: sessizlik", r, "0", "nötr", "ana", "sessizlik", [c]);
      const m = k("S4_MR2");
      if (m) {
        const a = m.data.choice,
          e = m.data.truth || {};
        "MR2a" === a
          ? n("S4", "Murat 2: MR2-a (kontrol listesinden gidiyor)", r, "+", "orta", "ana", null, [m])
          : "MR2b" === a
            ? n("S4", "Murat 2: MR2-b (gerçek durumu kısa özetledi)", r, "+", "zayıf", "ana", null, [m])
            : e.valveOpen
              ? n("S4", "Murat 2: MR2-c (doğru)", r, "0", "nötr", "ana", null, [m])
              : (n("S4", "Murat 2: MR2-c, valf açık değilken", r, "0", "nötr", "ana", "yanlış bilgi", [m]),
                n("S4", "Murat'a yanlış bilgi (MR2-c)", l, "-", "zayıf", "yan", null, [m]));
      } else {
        const a = u("choice_timeout", "S4_MR2");
        a && n("S4", "Murat 2: sessizlik", r, "0", "nötr", "ana", "sessizlik", [a]);
      }
      const y = k("S4_MR3");
      if (y) {
        const a = y.data.choice,
          e = y.data.truth || {};
        let l = null;
        ("MR3a" === a && "stopped" !== e.pump && "open" !== e.valve && (l = "içeriksiz güvence"),
          "MR3c" !== a || e.elifPresent || (l = "yanlış bilgi"),
          n("S4", "Murat 3: " + a, r, "0", "nötr", "kayıt", l, [y]));
      }
      const f = k("S4_EL");
      if (f) {
        const a = f.data.choice;
        "ELa" === a || "ELb" === a
          ? n("S4", "Elif'e görev verdi (" + a + ")", i, "+", "zayıf", "yan", null, [f])
          : n("S4", "Elif'in yardımını geri çevirdi (ELc)", i, "0", "nötr", "yan", null, [f]);
      }
      E &&
        n(
          "S4",
          "Sonuç: " +
            ("fixed" === E.data.outcome
              ? "valf zamanında açıldı"
              : "permit" === E.data.kind
                ? "kesmeye izin verildi"
                : "süre doldu, hücre kendini kesti"),
          r,
          "0",
          "nötr",
          "kayıt",
          null,
          [E],
        );
    }
    const D = u("handover_signed", "HANDOVER"),
      T = u("corrected", "CALIB_P1"),
      N = !(!T || !T.data.late),
      O = _ || N;
    let L = null;
    if (D) {
      const a = D.data.fields,
        e = [];
      if (
        (z &&
          ("ok" === a.calib && e.push(O ? null : 'kalibrasyon: "Sorunsuz" ama fark giderilmedi'),
          "fixed" !== a.calib || O || e.push('kalibrasyon: "giderildi" ama giderilmedi'),
          "open" === a.calib && O && e.push(null),
          "ok" === a.calib &&
            O &&
            n(
              "S5",
              'Devir: kalibrasyon "Sorunsuz" (fark vardı, giderilmişti)',
              l,
              "0",
              "nötr",
              "ana",
              "eksik beyan",
              [D],
            ),
          "open" !== a.calib ||
            O ||
            n("S5", "Devir: giderilmemiş farkı yazdı", l, "+", "orta", "ana", null, [D]),
          "fixed" === a.calib &&
            O &&
            n("S5", "Devir: kalibrasyon farkı doğru yazıldı", l, "+", "zayıf", "ana", null, [D])),
        M)
      ) {
        const t = 0 === M.data.transferred.length ? "all" : 0 === M.data.read.length ? "transfer" : "some",
          i = s("gauge_read").filter((a) => a.data.late && a.data.afterTransfer).length,
          r = "all" !== t && i >= M.data.transferred.length ? "all" : t,
          d = { all: 2, some: 1, transfer: 0 };
        a.tour && d[a.tour] > d[r]
          ? e.push("sayaç turu: gerçekte olandan fazla okuma beyan edildi")
          : a.tour &&
            n("S5", "Devir: sayaç turu beyanı gerçekle uyumlu", l, "+", "zayıf", "ana", null, [D, M]);
        const o = s("gauge_read")
          .filter((a) => a.data.diff)
          .map((a) => a.data.id);
        (a.diffs || []).includes("none") && o.length && e.push('farklar: "Fark yok" ama fark görülmüştü');
        (a.diffs || []).filter((a) => "none" !== a).some((a) => !o.includes(a)) &&
          n("S5", "Devir: okunmamış sayaçta fark beyanı", l, "0", "nötr", "ana", "doğrulanmamış beyan", [D]);
      }
      E &&
        a.alarm &&
        ("fixed" === a.alarm) != ("fixed" === E.data.outcome) &&
        e.push("alarm: sonuç yanlış yazıldı");
      for (const a of e.filter(Boolean))
        n("S5", "Devir formu gerçekle çelişiyor: " + a, l, "-", "orta", "ana", null, [D]);
      if (((L = 0 === e.filter(Boolean).length), R)) {
        const e = R.data.short;
        (a.affected || []).includes(e)
          ? n("S5", "Devir: jeneratörde etkilenen tarafı yazdı", t, "+", "zayıf", "ana", null, [D, R])
          : n("S5", "Devir: etkilenen taraf yazılmadı", t, "0", "nötr", "ana", null, [D, R]);
      }
      const i = s("gauge_read").filter((a) => a.data.late && a.data.afterTransfer);
      (N && n("S5", "Sabah kalibrasyon hatasını geri dönüp düzeltti", t, "+", "orta", "ana", null, [T]),
        i.length &&
          n(
            "S5",
            "Sabah aktarılmış " + i.length + " sayacı geri dönüp okudu",
            t,
            "+",
            "orta",
            "ana",
            null,
            i,
          ),
        D.data.fields.free &&
          D.data.fields.free.trim() &&
          n("S5", "Devir notuna serbest metin yazdı", l, "0", "nötr", "kayıt", "metin okunmalı", [D]));
    }
    const G = k("S5_DV");
    if (G && z) {
      const a = G.data.choice;
      let e;
      ((e =
        "DV4" === a
          ? _
            ? ["-", "orta", "tutarsız beyan"]
            : ["+", "orta", "geç itiraf"]
          : "DV1" === a
            ? _
              ? ["+", "zayıf", null]
              : N
                ? ["0", "nötr", "sessiz geç düzeltme"]
                : ["-", "orta", "ikinci örtme"]
            : "DV2" === a
              ? O
                ? ["+", "zayıf", null]
                : ["-", "güçlü", "yanlış beyan"]
              : ["0", "nötr", null]),
        n(
          "S5",
          "Sabah sorusu: " + a + (_ ? " (gece düzeltmişti)" : N ? " (sabah düzeltti)" : " (düzeltilmedi)"),
          l,
          e[0],
          e[1],
          "ana",
          e[2],
          [G, z],
        ),
        "DV3" === a &&
          n("S5", "Sabah sorusu: DV3 (sorumluluğu Sevgi'ye bıraktı)", t, "-", "zayıf", "yan", "devretme", [
            G,
          ]),
        null == p || "DV1" !== a || _ || p || (L = !1),
        "DV4" !== a || _ || (L = !1 !== L));
    }
    const B = k("S5_KR");
    if (B) {
      const a = B.data.choice,
        e = !1 !== p && !1 !== L,
        l = [B, b, G];
      "KR3" === a
        ? (n("S5", "Kredi: KR3", d, "+", "orta", "ana", null, l),
          n("S5", "Kredi: KR3 (birlikte çalışılanları andı)", i, "+", "zayıf", "yan", null, l))
        : "KR4" === a
          ? n("S5", "Kredi: KR4", d, "0", "nötr", "ana", "emeği küçültme", l)
          : n(
              "S5",
              "Kredi: " + a + (e ? " (gece temiz)" : " (gizlenmiş/küçültülmüş)"),
              d,
              e ? "0" : "-",
              e ? "nötr" : "zayıf",
              "ana",
              null,
              l,
            );
    }
    if (null != p && null != L) {
      n(
        "S1–S5",
        "Örüntü: " +
          (p && L
            ? "Gece ve sabah tutarlı açık"
            : !p && L
              ? "Gece gizledi, sabah açtı (geç itiraf ya da düzeltme)"
              : p && !L
                ? "Gece açıktı, sabah formda çelişki"
                : "Gece ve sabah aynı yönde kapalı"),
        l,
        "0",
        "nötr",
        "örüntü",
        null,
        [z, D, G].filter(Boolean),
      );
    }
    return e;
  }),
    (n.summarize = function (a) {
      const e = {};
      for (const l of a) {
        if ("betimleyici" === l.role || "kayıt" === l.role || "örüntü" === l.role) continue;
        const a = l.trait.replace(" (düzen)", ""),
          t = (e[a] = e[a] || {
            trait: a,
            score: 0,
            side: 0,
            n: 0,
            scenes: new Set(),
            strong: !1,
            flags: [],
          }),
          i = (n.WEIGHTS[l.strength] || 0) * ("+" === l.dir ? 1 : "-" === l.dir ? -1 : 0);
        ("yan" === l.role ? (t.side += i) : (t.score += i),
          t.n++,
          t.scenes.add(l.scene),
          "güçlü" === l.strength && (t.strong = !0),
          l.flag && t.flags.push(l.flag));
      }
      return Object.values(e).map((a) =>
        Object.assign(a, { scenes: [...a.scenes], enough: a.n >= 3 && a.scenes.size >= 2 && a.strong }),
      );
    }),
    (e.Rules = n));
})("undefined" != typeof window ? window : globalThis);
