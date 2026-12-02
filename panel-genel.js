/* Metabar Wise Yönetim — Genel bakış (tasarım: Main.dc.html). Özet sayfasının en üstünde çizilir.
   Yapılacaklar: başvuru, gönderim, içerik, UGC, ödeme, materyal ve uyarılar tek listede; düğmeler İşlemler ekranını açar. */
(function () {
  "use strict";
  var MWP = window.MWP = window.MWP || { sayfalar: {} };
  MWP.sayfalar = MWP.sayfalar || {};
  var LS = "mwp-yap-done", filtre = "tum";
  var ROL_AD = { diyetisyen: "Diyetisyen", influencer: "Influencer", kurum: "Kurum", klinik: "Kurum", hekim: "Hekim", ugc: "UGC" };
  function onayAd(p) { return { kurum: "Kurum aç", klinik: "Kurum aç", influencer: "Deneme ile onayla" }[p] || "Onayla"; }
  function oku() { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { return {}; } }
  function yaz(o) { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} }
  // Havale/EFT ile ödeme bekleyen siparişler (Ödeme bekleyenler sayfasıyla aynı sorgu ve süzgeç; salt okuma).
  var SIP = null, SIP_T = 0, SIP_YUK = false;
  var SIP_Q = '{ orders(first: 100, query: "financial_status:pending status:open", sortKey: CREATED_AT, reverse: true) { nodes { id name createdAt cancelledAt tags purchasingEntity { __typename } customer { id displayName } shippingAddress { firstName } totalPriceSet { shopMoney { amount } } } } }';
  function siparisCek(y, kap) {
    if (SIP_YUK || !y || typeof y.gql !== "function" || (SIP && Date.now() - SIP_T < 3e5)) return;
    SIP_YUK = true;
    Promise.resolve().then(function () { return y.gql(SIP_Q); }).then(function (r) {
      var n = (r && r.orders && r.orders.nodes) || [];
      SIP = n.filter(function (o) { return o && !o.cancelledAt && !(o.purchasingEntity && o.purchasingEntity.__typename === "PurchasingCompany") && !(o.tags || []).some(function (t) { return String(t).toLowerCase() === "b2b"; }); });
    }, function () { SIP = SIP || []; }).then(function () {
      SIP_T = Date.now(); SIP_YUK = false;
      if (SIP && SIP.length && kap && document.body.contains(kap)) { try { MWP.ciz("genel", kap); } catch (e) {} }
    });
  }

  function isler(D, y) {
    var L = [], ROWS = {};
    (D.d || []).forEach(function (r) { ROWS[String(r[0])] = r; });
    (D.ba || []).forEach(function (a) {
      var prog = a[3] || "diyetisyen";
      L.push({ k: "ba-" + a[0], tur: "Başvuru", g: y.rolGrup(prog), rol: ROL_AD[prog] || prog, ad: a[1] || String(a[2] || "").split("@")[0], alt: [a[4], a[5]].filter(Boolean).join(" · "), gun: y.gunFark(a[6]), id: a[0],
        ikinci: ["Ayrıntı", { git: "basvurular", sec: a[0] }], ana: [onayAd(prog), { is: "onay", prog: prog, id: a[0], kaynak: "Yapılacaklar" }] });
    });
    var pk = [];
    if (Array.isArray(D.gn) && D.gn.length) D.gn.forEach(function (g) { pk.push({ id: String(g[0]), ad: g[1], kod: g[2], dur: g[3], t: g[7] }); });
    else (D.d || []).forEach(function (r) { var p = String(r[22] || "").split(":"); if (p[0] && p[1]) pk.push({ id: String(r[0]), ad: r[1], kod: p[0], dur: p[1], t: p[2] }); });
    pk.forEach(function (p) {
      var r = ROWS[p.id] || [], ad = p.ad || r[1] || String(r[2] || "").split("@")[0];
      var rl = r[4] || ((D.uj || []).some(function (u) { return String(u[0]) === p.id && String(u[2]).toUpperCase() === String(p.kod).toUpperCase(); }) ? "ugc" : "influencer");
      var m = { onay: ["Gönderim", "Paket onaylandı, kargoya verilecek", ["Kargoya verildi", { is: "paket", paket: p.kod, durum: "kargo" }]],
        kargo: ["Gönderim", "Kargoda, teslim bekleniyor", ["Teslim edildi", { is: "paket", paket: p.kod, durum: "teslim" }]],
        teslim: ["İçerik", "Teslim edildi, içerik bekleniyor", ["İçeriği onayla", { is: "paket", paket: p.kod, durum: "tamam" }]],
        gecikti: ["İçerik", "Paylaşım süresi geçti, içerik gelmedi", ["İçeriği onayla", { is: "paket", paket: p.kod, durum: "tamam" }]],
        ihlal: ["İçerik", "Sözleşme ihlali: perakende değeri faturalanacak", null] }[p.dur];
      if (!m) return;
      var it = { k: "pk-" + p.id + "-" + p.kod + "-" + p.dur, tur: m[0], g: y.rolGrup(rl), rol: ROL_AD[rl] || rl, ad: ad + " · " + p.kod, alt: m[1], gun: y.gunFark(p.t), id: p.id, acil: p.dur === "gecikti" || p.dur === "ihlal" };
      if (m[2]) { m[2][1].id = p.id; it.ana = m[2]; } else it.ana = ["Kaydı aç", { kisi: p.id }];
      it.ikinci = ["Gönderimler", { git: "gonderimler" }];
      L.push(it);
    });
    (D.uj || []).forEach(function (u) {
      var id = String(u[0]), kod = String(u[2] || ""), as = u[3], ad = (u[1] || "") + " · " + kod, g = y.gunFark(u[4]), ucret = Number(u[5]) || 0;
      if (as === "talep") L.push({ k: "uj-" + id + "-" + kod + "-talep", tur: "UGC", g: "ugc", rol: kod + " talep", ad: ad, alt: "Yeni iş talebi · onaylayınca kargo süreci başlar", gun: g, id: id, ikinci: ["UGC işleri", { git: "ugc" }], ana: ["Onayla", { is: "ugc", id: id, kod: kod, durum: "onay" }] });
      if (as === "teslim") L.push({ k: "uj-" + id + "-" + kod + "-teslim", tur: "UGC", g: "ugc", rol: kod + " teslim", ad: ad, alt: "İçerik teslim edildi · inceleme bekliyor", gun: g, id: id, ana: ["Onayla", { is: "ugc", id: id, kod: kod, durum: "onaylandi" }], ikinci: ["Revizyon iste", { is: "ugc", id: id, kod: kod, durum: "revizyon" }] });
      if (as === "onaylandi") L.push({ k: "uj-" + id + "-" + kod + "-odeme", tur: "Ödeme", g: "ugc", rol: "UGC", ad: ad + (ucret ? " · " + y.tl(ucret) : ""), alt: ucret ? "İçerik onaylandı · iş ücreti ödenecek" : "İçerik onaylandı · iş ücreti girilmemiş", gun: g, id: id,
        ikinci: ["Ödemeler", { git: "odemeler" }], ana: ucret ? ["Ödendi", { is: "odeme", id: id, tutar: ucret, kalem: kod }] : ["Ücret gir", { is: "ugc", id: id, kod: kod }] });
    });
    (D.d || []).forEach(function (r) {
      if (r[5] !== "nakit") return;
      var kalan = (Number(r[13]) || 0) - (Number(r[23]) || 0);
      if (kalan <= 0) return;
      L.push({ k: "od-" + r[0] + "-" + Math.round(kalan), tur: "Ödeme", g: y.rolGrup(r[4]), rol: ROL_AD[r[4]] || r[4], ad: (r[1] || "") + " · " + y.tl(kalan), alt: "Onaylı nakit hakediş · belgesini kontrol edin", gun: null, id: r[0],
        ikinci: ["Ödemeler", { git: "odemeler" }], ana: ["Ödendi", { is: "odeme", id: r[0], tutar: Math.round(kalan * 100) / 100, kalem: "hakedis" }] });
    });
    var IU = MWP.isUret || {}, iuMt = null, iuIc = null;
    try { if (typeof IU.materyal === "function") iuMt = IU.materyal(D) || []; } catch (e) { iuMt = null; }
    try { if (typeof IU.icerik === "function") iuIc = IU.icerik(D) || []; } catch (e) { iuIc = null; }
    var NX_AD = { hazir: "Hazırlanıyor", kargo: "Kargoya verildi", teslim: "Teslim edildi" };
    if (iuMt) iuMt.forEach(function (it) {
      it.ikinci = ["Ayrıntı", { git: "materyal" }];
      it.ana = it.no && it.sonraki ? [NX_AD[it.sonraki] || "İlerlet", { is: "materyal", id: it.id, no: it.no, durum: it.sonraki }] : ["Materyal", { git: "materyal" }];
      L.push(it);
    });
    if (iuIc) iuIc.forEach(function (it) { it.ana = ["Kütüphane", { git: "icerik" }]; L.push(it); });
    if (!iuMt) (D.mt || []).forEach(function (m) {
      var dur = String(m[5] || "yeni"), g = y.gunFark(m[6]), no = String(m[8] || "");
      var nx = { yeni: ["Hazırlanıyor", "hazir", "Yeni talep · hazırlanacak"], hazir: ["Kargoya verildi", "kargo", "Hazırlanıyor · kargoya verilecek"], kargo: ["Teslim edildi", "teslim", "Kargoda · teslimi kontrol edin"] }[dur];
      if (!nx || (dur === "kargo" && !(g >= 7))) return;
      var ozet = [m[4] ? m[4] + " adet" : "", String(m[3] || "materyal").toLocaleLowerCase("tr-TR")].filter(Boolean).join(" ");
      L.push({ k: "mt-" + m[0] + "-" + (no || m[6]) + "-" + dur, tur: "Materyal", g: "kurum", rol: m[2] ? "Kurum" : "Hekim", ad: (m[1] || "") + " · " + ozet, alt: nx[2] + (no ? " · #" + no : ""), gun: g, id: String(m[0]), acil: dur === "yeni" && g != null && g >= 3,
        ikinci: ["Ayrıntı", { git: "materyal" }], ana: no ? [nx[0], { is: "materyal", id: m[0], no: no, durum: nx[1] }] : ["Materyal", { git: "materyal" }] });
    });
    if (!iuIc) (D.ic || []).forEach(function (c) {
      var g = y.gunFark(c[5]), kg = y.kalanGun(c[7]), ugc = String(c[2]) === "ugc";
      if (!ugc && c[6] === "revize" && g != null && g >= 5) L.push({ k: "ic-" + c[0] + "-" + c[3] + "-" + c[5] + "-rev", tur: "İçerik", g: y.rolGrup(c[2]), rol: ROL_AD[c[2]] || c[2], ad: (c[1] || "") + " · " + (c[3] || "içerik"), alt: "Revize istendi · " + g + " gündür yeni bağlantı gelmedi", gun: g, id: String(c[0]), acil: g >= 10,
        ikinci: ["Kütüphane", { git: "icerik" }], ana: ["Onayla", { is: "icerik", id: c[0], platform: c[3], durum: "onay" }] });
      if (c[6] === "onay" && kg != null && kg >= 0 && kg <= 14) L.push({ k: "ic-" + c[0] + "-" + c[3] + "-" + c[7] + "-lis", tur: "İçerik", g: y.rolGrup(c[2]), rol: ROL_AD[c[2]] || c[2], ad: (c[1] || "") + " · " + (c[3] || "içerik"), alt: "Kullanım hakkı " + (kg === 0 ? "bugün" : kg + " gün içinde") + " bitiyor · reklamdaysa durdurun", gun: null, id: String(c[0]), acil: kg <= 7,
        ana: ["Kütüphane", { git: "icerik" }] });
    });
    (D.uj || []).forEach(function (u) {
      var kg = y.kalanGun(u[6]);
      if ((u[3] === "onaylandi" || u[3] === "odendi") && kg != null && kg >= 0 && kg <= 14) L.push({ k: "ujl-" + u[0] + "-" + u[2] + "-" + u[6], tur: "UGC", g: "ugc", rol: String(u[2]) + " hak", ad: (u[1] || "") + " · " + u[2], alt: "Kullanım hakkı " + (kg === 0 ? "bugün" : kg + " gün içinde") + " bitiyor", gun: null, id: String(u[0]), acil: kg <= 7,
        ana: ["Süreyi uzat", { is: "ugchak", id: u[0], kod: u[2] }] });
    });
    (SIP || []).forEach(function (o) {
      var g = o.createdAt ? Math.max(0, Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 864e5)) : null;
      var tut = Number(o.totalPriceSet && o.totalPriceSet.shopMoney && o.totalPriceSet.shopMoney.amount) || 0;
      var kim = (o.customer && o.customer.displayName) || (o.shippingAddress && o.shippingAddress.firstName) || "Müşteri";
      L.push({ k: "sip-" + String(o.id).replace(/\D/g, ""), tur: "Ödeme bekleyen sipariş", g: "tum", rol: "Havale / EFT", ad: kim + " · " + (o.name || ""), alt: y.tl(tut) + " · " + (g ? g + " gündür ödeme bekliyor" : "bugün geldi") + " · ödeme gelmeden kargoya verilmemeli", gun: g, id: "", git: "odeme", acil: g != null && g >= 3,
        ana: ["Ödeme bekleyenler", { git: "odeme" }] });
    });
    (D.uy || []).forEach(function (u) {
      L.push({ k: "uy-" + u[0] + "-" + u[3], tur: "Uyarı", g: "tum", rol: "", ad: (u[1] || "") + " · " + (u[2] || ""), alt: u[4] || "", gun: null, id: u[0], acil: true, ana: ["İncele", { kisi: u[0] }] });
    });
    var r = y.rol();
    if (r !== "tum") L = L.filter(function (x) { return x.g === r || x.g === "tum"; });
    L.sort(function (a, b) { return (b.acil ? 1 : 0) - (a.acil ? 1 : 0) || (b.gun == null ? -1 : b.gun) - (a.gun == null ? -1 : a.gun); });
    return L;
  }

  var CSS = '<style id="mwp-genel-css">' +
    '.mwpg{display:flex;flex-direction:column;gap:20px;margin-bottom:28px}' +
    '.mwpg-eb{font-size:12px;font-weight:800;letter-spacing:.12em;color:var(--accent)}.mwpg-h1{font-size:40px;line-height:1.08;margin:4px 0 0;font-weight:700}.mwpg-lead{margin:6px 0 0;color:var(--muted);font-size:15px}.mwpg-lead b{color:var(--ink)}' +
    '.mwpg-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.mwpg-kp{padding:18px 20px;display:flex;flex-direction:column;gap:6px;min-width:0}.mwpg-kp b{font-size:30px;font-weight:600;line-height:1.1}.mwpg-kp span.t{font-size:13px;color:var(--muted)}' +
    '.mwpg-g{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}' +
    '.mwpg-y{overflow:hidden}.mwpg-yh{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:20px 24px 16px}.mwpg-yh h2{margin:0 auto 0 0;font-size:21px;font-weight:600}' +
    '.mwpg-f{border:0;background:var(--s2);border-radius:999px;padding:3px 11px;font-size:12.5px;font-weight:700;color:var(--brand-strong);cursor:pointer}.mwpg-f[aria-pressed=true]{background:var(--ink);color:#fff}' +
    '.mwpg-r{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:14px 24px;border-top:1px solid var(--line)}.mwpg-r.is-acil{background:#fffafb}.mwpg-r.is-done{opacity:.55}.mwpg-r.is-done b{text-decoration:line-through}' +
    '.mwpg-a{min-width:72px;text-align:center;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:700;background:var(--s2);color:var(--brand-strong)}.mwpg-a.k{background:var(--bad-soft);color:var(--bad)}.mwpg-a.s{background:var(--hl-soft);color:var(--warn)}.mwpg-a.y{background:var(--ok-soft);color:var(--ok)}' +
    '.mwpg-m{flex:1 1 260px;min-width:0}.mwpg-m small{display:block;font-size:11.5px;font-weight:700;letter-spacing:.06em;color:var(--muted)}.mwpg-m b{display:block;font-size:15px}.mwpg-m b button{all:unset;cursor:pointer}.mwpg-m b button:hover{text-decoration:underline}.mwpg-m span{display:block;font-size:13px;color:var(--muted)}' +
    '.mwpg-b{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mwpg-b .btn{padding:7px 14px;font-size:13.5px}.mwpg-b .btn-acc{background:var(--accent);border-color:var(--accent);color:#fff}.mwpg-b .btn-acc:hover{filter:brightness(.92);color:#fff}.mwpg-ok{width:38px;padding:7px 0!important}' +
    '.mwpg-n{padding:14px 24px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)}' +
    '.mwpg-side{display:flex;flex-direction:column;gap:16px}.mwpg-sc{padding:20px}.mwpg-sc h3{margin:0 0 12px;font-size:18px;font-weight:600}' +
    '.mwpg-sl{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px;color:var(--muted)}.mwpg-sl b{color:var(--ink)}.mwpg-sl:last-of-type{border-bottom:0}.mwpg-sp{margin:10px 0 0;font-size:13px;color:var(--muted)}' +
    '.mwpg-dl{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}.mwpg-dl:last-of-type{border-bottom:0}.mwpg-dl i{font-style:normal;flex:none;min-width:24px;height:24px;border-radius:999px;display:grid;place-items:center;font-size:12px;font-weight:800}' +
    '.mwpg-pr{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:8px 12px;font-size:13.5px}.mwpg-pr b{text-align:right}.mwpg-wide{width:100%;margin-top:12px}' +
    '.mwpg-ayr{display:flex;align-items:center;gap:12px;margin-top:8px}.mwpg-ayr hr{flex:1;border:0;border-top:1px solid var(--line)}.mwpg-ayr span{font-size:12px;font-weight:700;letter-spacing:.1em;color:var(--muted);text-transform:uppercase}' +
    '@media(max-width:1180px){.mwpg-g{grid-template-columns:1fr}.mwpg-k{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media(max-width:600px){.mwpg-h1{font-size:30px}.mwpg-yh,.mwpg-r{padding-left:16px;padding-right:16px}.mwpg-kp b{font-size:24px}}' +
    '</style>';

  function yas(x, d) {
    if (d) return '<span class="mwpg-a y">Yapıldı</span>';
    if (x.gun == null) return '<span class="mwpg-a' + (x.acil ? " k" : "") + '">' + (x.acil ? "Dikkat" : "Bekliyor") + "</span>";
    return '<span class="mwpg-a ' + (x.acil || x.gun >= 6 ? "k" : x.gun >= 3 ? "s" : "") + '">' + (x.gun === 0 ? "Bugün" : x.gun + " gün") + "</span>";
  }
  function dugme(e, sinif, y, i) { return '<button type="button" class="btn ' + sinif + '" data-mwpg-is="' + i + '">' + y.esc(e[0]) + "</button>"; }

  function ciz(kap, D, y) {
    if (!document.getElementById("mwp-genel-css")) document.head.insertAdjacentHTML("beforeend", CSS);
    var L = isler(D, y), done = oku(), G = D.guncel ? Date.parse(D.guncel) : NaN;
    // Özet yenilendiyse "yapıldı" işaretleri düşer
    var dg = false; Object.keys(done).forEach(function (k) { if (!isNaN(G) && G > done[k]) { delete done[k]; dg = true; } }); if (dg) yaz(done);
    var acik = L.filter(function (x) { return !done[x.k]; });
    var gecik = acik.filter(function (x) { return x.acil || (x.gun != null && x.gun >= 6); }).length;
    var tarih = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" }).toLocaleUpperCase("tr-TR");
    var enEski = acik.filter(function (x) { return x.gun != null; }).sort(function (a, b) { return b.gun - a.gun; })[0];
    var odT = 0, odK = {}, r = y.rol(), uy = function (g) { return r === "tum" || g === r; };
    (D.d || []).forEach(function (x) { if (x[5] === "nakit" && uy(y.rolGrup(x[4]))) { var k = (Number(x[13]) || 0) - (Number(x[23]) || 0); if (k > 0) { odT += k; odK[x[0]] = 1; } } });
    if (uy("ugc")) (D.uj || []).forEach(function (u) { if (u[3] === "onaylandi" && Number(u[5])) { odT += Number(u[5]); odK[u[0]] = 1; } });
    var iys = D.iys || [], iysOn = iys.filter(function (x) { return x[1] === "ONAY"; }).length;
    function kpi(t, b, s, cls) { return '<div class="card mwpg-kp"><span class="eyebrow">' + y.esc(t) + "</span><b class=\"disp\">" + y.esc(b) + "</b>" + (s ? (cls ? '<span><span class="mwp-chip ' + cls + '">' + y.esc(s) + "</span></span>" : '<span class="t">' + y.esc(s) + "</span>") : "") + "</div>"; }
    var h = '<div class="mwpg"><div><div class="mwpg-eb">' + y.esc(tarih) + '</div><h1 class="disp mwpg-h1">' + (acik.length ? "Bugün " + acik.length + " iş sizi bekliyor" : "Ortak işleri güncel") + '</h1><p class="mwpg-lead">' + (acik.length ? 'En eski iş en üstte. <b>Uygula</b>, işlemi İşlemler ekranında önizletir ve tek tıkla tamamlar.' : 'Başvuru, gönderim, UGC, materyal ve hakediş kuyruğunda bekleyen yok. Sipariş ve satış konuları aşağıdaki özette.') + '</p></div>';
    h += '<div class="mwpg-k">' + kpi("Bekleyen iş", String(acik.length), gecik ? gecik + " gecikmiş veya acil" : "gecikme yok", gecik ? "k" : "y") +
      kpi("En eski iş", enEski ? (enEski.gun === 0 ? "Bugün" : enEski.gun + " gün") : "—", enEski ? String(enEski.ad).split(" · ")[0] + " · " + enEski.tur.toLocaleLowerCase("tr-TR") : "bekleyen iş yok") +
      kpi("Ödemeye hazır", y.tl(odT), Object.keys(odK).length ? Object.keys(odK).length + " ortak · nakit hakediş ve UGC ücreti" : "bekleyen ödeme yok") +
      kpi("İYS kayıtları", String(iys.length), iys.length ? iysOn + " onay · " + (iys.length - iysOn) + " ret" : "kayıt yok", iys.length ? "s" : "") + "</div>";
    var turler = {}; L.forEach(function (x) { turler[x.tur] = (turler[x.tur] || 0) + 1; });
    if (filtre !== "tum" && !turler[filtre]) filtre = "tum";
    var gor = L.filter(function (x) { return filtre === "tum" || x.tur === filtre; });
    gor.sort(function (a, b) { return (done[a.k] ? 1 : 0) - (done[b.k] ? 1 : 0); });
    MWP._genelIsler = gor;
    var yl = '<section class="card mwpg-y" aria-label="Yapılacaklar"><div class="mwpg-yh"><h2 class="disp">Yapılacaklar</h2>' +
      '<button type="button" class="mwpg-f" data-mwpg-f="tum" aria-pressed="' + (filtre === "tum") + '">Tümü ' + L.length + "</button>" +
      Object.keys(turler).map(function (t) { return '<button type="button" class="mwpg-f" data-mwpg-f="' + y.esc(t) + '" aria-pressed="' + (filtre === t) + '">' + y.esc(t) + " " + turler[t] + "</button>"; }).join("") + "</div>";
    if (!gor.length) yl += '<div class="mwpg-n">Bekleyen iş yok.</div>';
    gor.forEach(function (x, i) {
      var d = !!done[x.k];
      yl += '<div class="mwpg-r' + (x.acil && !d ? " is-acil" : "") + (d ? " is-done" : "") + '">' + yas(x, d) +
        '<div class="mwpg-m"><small>' + y.esc(x.tur.toLocaleUpperCase("tr-TR")) + (x.rol ? " · " + y.esc(String(x.rol).toLocaleUpperCase("tr-TR")) : "") + '</small><b><button type="button" ' + (x.git ? 'data-mwpg-git="' + y.esc(x.git) + '"' : 'data-mwpg-kisi="' + y.esc(x.id) + '"') + '>' + y.esc(x.ad) + "</button></b><span>" + y.esc(x.alt) + "</span></div>" +
        '<div class="mwpg-b">' + (d ? '<button type="button" class="btn" data-mwpg-geri="' + y.esc(x.k) + '">Geri al</button>' :
          (x.ikinci ? dugme(x.ikinci, "", y, i + ":2") : "") + (x.ana ? dugme(x.ana, "btn-acc", y, i + ":1") : "") + '<button type="button" class="btn mwpg-ok" data-mwpg-ok="' + y.esc(x.k) + '" aria-label="Yapıldı olarak işaretle" title="Yapıldı">✓</button>') + "</div></div>";
    });
    yl += "</section>";
    // Sağ sütun
    var son = isNaN(G) ? null : G, saat = function (t) { return new Date(t).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); };
    var yan = '<section class="card mwpg-sc"><h3 class="disp">Özet durumu</h3><div class="mwpg-sl"><span>Son güncelleme</span><b>' + (son ? saat(son) : "—") + '</b></div><div class="mwpg-sl"><span>Sonraki</span><b>' + (son ? saat(son + 36e5) : "—") + "</b></div>" +
      '<p class="mwpg-sp">Yapıldı işaretlediğiniz işler özet yenilenene kadar soluk görünür; aynı işi ikinci kez yapmazsınız.</p></section>';
    var gk = L.filter(function (x) { return /^pk-.*-gecikti$/.test(x.k); }).length, ts = L.filter(function (x) { return /^pk-.*-teslim$/.test(x.k); }).length;
    var lis = (D.uj || []).filter(function (u) { var k = y.kalanGun(u[6]); return (u[3] === "onaylandi" || u[3] === "odendi") && k != null && k >= 0 && k <= 30; }).length;
    var dl = [];
    if (gk) dl.push(["k", gk, "Paylaşım süresi dolmuş gönderim"]);
    if (ts) dl.push(["s", ts, "İçeriği beklenen teslim edilmiş paket"]);
    if (lis) dl.push(["s", lis, "Kullanım hakkı 30 günde biten UGC içeriği"]);
    if (iys.length) dl.push(["k", iys.length, "İYS kaydı (onay ve ret)"]);
    yan += '<section class="card mwpg-sc"><h3 class="disp">Bu hafta dolacaklar</h3>' + (dl.length ? dl.map(function (q) { return '<div class="mwpg-dl"><i class="mwp-chip ' + q[0] + '">' + q[1] + "</i><span>" + y.esc(q[2]) + "</span></div>"; }).join("") : '<p class="mwpg-sp" style="margin:0">Süresi dolan iş yok.</p>') +
      (iys.length ? '<button type="button" class="btn mwpg-wide" data-mwpg-git="iys">İYS kayıtlarını aç</button>' : "") + "</section>";
    var dy = 0, inf = 0, den = 0, kur = 0, hek = 0, ugc = {};
    (D.d || []).forEach(function (x) { var g = y.rolGrup(x[4]); if (g === "diyetisyen") dy++; else if (g === "influencer") { inf++; if (Number(x[21])) den++; } else if (g === "kurum") { if (String(x[4]).toLowerCase() === "hekim") hek++; else kur++; } });
    (D.uj || []).forEach(function (u) { if (u[3] !== "iptal") ugc[u[0]] = 1; });
    yan += '<section class="card mwpg-sc"><h3 class="disp">Programlar</h3><div class="mwpg-pr"><span>Diyetisyen</span><b>' + dy + ' aktif</b><span>Influencer</span><b>' + inf + " aktif" + (den ? " · " + den + " deneme" : "") + "</b><span>UGC</span><b>" + Object.keys(ugc).length + " aktif</b><span>Hekim / Kurum</span><b>" + kur + " kurum · " + hek + " hekim</b></div></section>";
    h += '<div class="mwpg-g">' + yl + '<aside class="mwpg-side">' + yan + "</aside></div>";
    h += '<div class="mwpg-ayr"><hr><span>Satış ve sipariş özeti</span><hr></div></div>';
    kap.innerHTML = h;
    siparisCek(y, kap);
    if (!kap.__mwpg) {
      kap.__mwpg = true;
      kap.addEventListener("click", function (e) {
        var t = e.target; if (!t.closest) return;
        var f = t.closest("[data-mwpg-f]"); if (f) { filtre = f.getAttribute("data-mwpg-f"); MWP.ciz("genel", kap); return; }
        var ok = t.closest("[data-mwpg-ok]"); if (ok) { var o = oku(); o[ok.getAttribute("data-mwpg-ok")] = Date.now(); yaz(o); MWP.ciz("genel", kap); return; }
        var gr = t.closest("[data-mwpg-geri]"); if (gr) { var p = oku(); delete p[gr.getAttribute("data-mwpg-geri")]; yaz(p); MWP.ciz("genel", kap); return; }
        var gt = t.closest("[data-mwpg-git]"); if (gt) { MWP.y.git(gt.getAttribute("data-mwpg-git")); return; }
        var ks = t.closest("[data-mwpg-kisi]"); if (ks) { MWP.y.kisiAc(ks.getAttribute("data-mwpg-kisi")); return; }
        var b = t.closest("[data-mwpg-is]"); if (!b) return;
        var q = b.getAttribute("data-mwpg-is").split(":"), x = (MWP._genelIsler || [])[Number(q[0])]; if (!x) return;
        var e2 = q[1] === "1" ? x.ana : x.ikinci; if (!e2) return;
        var p2 = e2[1];
        if (!p2) return;
        if (p2.git) { if (p2.sec) MWP.basvuruSec = p2.sec; MWP.y.git(p2.git); return; }
        if (p2.kisi) { MWP.y.kisiAc(p2.kisi); return; }
        var c = {}; Object.keys(p2).forEach(function (k) { c[k] = p2[k]; }); if (!c.kaynak) c.kaynak = "Genel bakış";
        MWP.y.islemAc(c);
      });
    }
  }
  MWP.sayfalar.genel = { baslik: "Genel bakış", ciz: ciz, isler: isler };
})();
