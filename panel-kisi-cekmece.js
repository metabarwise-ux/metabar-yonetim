/* Metabar Wise Yönetim — Kişi kartı (tasarım: Kisi.dc.html).
   1) MWP.kisiAc(id): sağdan açılan çekmece. Uygulamanın her yerinde [data-kisi="ID"] taşıyan öğeye tıklanınca açılır;
      tablolardaki Shopify müşteri bağlantıları (shopify:admin/customers/ID), kişi özette varsa otomatik [data-kisi] alır.
   2) MWP.sayfalar['kisi-cekmece']: tasarımdaki "Ortaklar" düzeni — solda liste, sağda seçili kişinin kartı.
   Veri: uzman.yonetim özeti (d, ba, uj, gn, ic, mt) + varsa salt okunur Admin API sorgusu (etiketler, not, telefon).
   Hiçbir şey yazmaz: durum değişikliği İşlemler ekranına (y.islemAc), not düzenleme Shopify müşteri kaydına gider. */
(function () {
  'use strict';
  var GUN = 864e5;
  var MWP = window.MWP = window.MWP || { sayfalar: {} };
  MWP.sayfalar = MWP.sayfalar || {};

  /* ---------- yardımcılar (sözleşmedeki y; yoksa yedek) ---------- */
  function esc0(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var YEDEK = {
    esc: esc0,
    tl: function (n) { return '₺' + new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0)); },
    tl2: function (n) { return '₺' + new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0); },
    musteri: function (id) { return 'shopify:admin/customers/' + encodeURIComponent(id); },
    islemAc: function (p) { var q = new URLSearchParams(); Object.keys(p || {}).forEach(function (k) { if (p[k] != null && p[k] !== '') q.set(k === 'is' ? 'islem' : k, p[k]); }); location.hash = '#/islem?' + q.toString(); },
    git: function (ad) { location.hash = '#/' + ad; },
    rol: function () { return 'tum'; }
  };
  var SON_Y = null;
  function Y(y) { var b = y || SON_Y || MWP.y || {}; var o = {}; Object.keys(YEDEK).forEach(function (k) { o[k] = typeof b[k] === 'function' ? b[k] : YEDEK[k]; }); o.gql = typeof b.gql === 'function' ? b.gql : (typeof MWP.gql === 'function' ? MWP.gql : null); return o; }

  function tarih(t) { if (!t) return null; var x = new Date(String(t).length <= 10 ? t + 'T12:00:00' : t); return isNaN(x) ? null : x; }
  function kisa(d) { return d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : '—'; }
  function gecen(d) { return d ? Math.max(0, Math.floor((Date.now() - d.getTime()) / GUN)) : null; }
  function guvenliUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function bas(ad) { return String(ad || '?').trim().split(/\s+/).filter(function (w) { return !/^(dr|dyt|uzm)\.?$/i.test(w); }).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toLocaleUpperCase('tr-TR') || '?'; }
  function norm(s) { return String(s || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' '); }

  var ROL = { diyetisyen: 'Diyetisyen', hekim: 'Hekim', klinik: 'Kurum', kurum: 'Kurum', influencer: 'Influencer', ugc: 'UGC' };
  var MOD = { kredi: 'Ürün kredisi', nakit: 'Nakit', kazancsiz: 'Kazançsız' };
  var UJ = { talep: 'Talep edildi', onay: 'Onaylandı · kargo hazırlanıyor', kargo: 'Kargoda', uretim: 'Çekimde', teslim: 'Teslim edildi · inceleniyor', revizyon: 'Düzeltme istendi', onaylandi: 'İçerik onaylandı · ödeme bekliyor', odendi: 'Ödendi', iptal: 'İptal' };
  var PK = { onay: 'Kargolanacak', kargo: 'Kargoda', teslim: 'Teslim edildi', tamam: 'Tamamlandı', gecikti: 'Paylaşım süresi doldu', ihlal: 'Sözleşme ihlali' };
  var IC = { onay: 'Onaylandı', revize: 'Düzeltme istendi', red: 'Reddedildi', bekliyor: 'Bekliyor' };
  var MT = { yeni: 'Yeni talep', hazir: 'Hazırlanıyor', kargo: 'Kargoda', teslim: 'Teslim edildi' };
  var PL = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', diger: 'Diğer' };
  var TON = { gecikti: 'critical', ihlal: 'critical', red: 'critical', revizyon: 'warning', revize: 'warning', onay: 'info', kargo: 'info', teslim: 'warning', yeni: 'warning', talep: 'warning', onaylandi: 'warning', tamam: 'success', odendi: 'success', hazir: 'info' };

  /* ---------- dizin (özet başına bir kez) ---------- */
  var DIZ = null, DIZ_D = null;
  function dizin(D) {
    if (DIZ && DIZ_D === D) return DIZ;
    var K = {}, ADLAR = {};
    function kisi(id) { id = String(id || ''); return K[id] || (K[id] = { id: id, d: null, ba: [], uj: [], gn: [], ic: [], mt: [], ad: '', email: '' }); }
    function adEkle(ad, id) { var n = norm(ad); if (!n || !id) return; (ADLAR[n] = ADLAR[n] || {})[id] = 1; }
    (D.d || []).forEach(function (r) { if (!r || r[0] == null) return; var k = kisi(r[0]); k.d = r; k.ad = r[1] || k.ad; k.email = r[2] || k.email; adEkle(r[1], k.id); });
    (D.ba || []).forEach(function (r) { if (!r || r[0] == null) return; var k = kisi(r[0]); k.ba.push(r); k.ad = k.ad || r[1]; k.email = k.email || r[2]; adEkle(r[1], k.id); });
    ['uj', 'gn', 'ic', 'mt'].forEach(function (f) { (D[f] || []).forEach(function (r) { if (!r || r[0] == null || r[0] === '') return; var k = kisi(r[0]); k[f].push(r); k.ad = k.ad || r[1]; adEkle(r[1], k.id); }); });
    // Aynı e-postayla başvurmuş mevcut ortak: başvuruyu ortağın kartında da göster.
    Object.keys(K).forEach(function (id) { var k = K[id]; if (k.d || !k.ba.length) return; var em = norm(k.email); if (!em) return; Object.keys(K).forEach(function (j) { if (j !== id && K[j].d && norm(K[j].email) === em) K[j].ba = K[j].ba.concat(k.ba.filter(function (b) { return K[j].ba.indexOf(b) < 0; })); }); });
    // Müşteri kaydında ad yoksa: e-posta, o da yoksa uzman kodu gösterilir ("İsimsiz" yerine).
    Object.keys(K).forEach(function (id) { var k = K[id]; if (String(k.ad || '').trim()) return; k.adYok = true; k.ad = k.email || (k.d && k.d[3]) || ''; });
    DIZ = { K: K, kisi: kisi, ADLAR: ADLAR, yeni: ['uj', 'gn', 'ic', 'mt'].some(function (f) { return Array.isArray(D[f]); }) };
    DIZ_D = D;
    return DIZ;
  }

  /* ---------- veri edinme ---------- */
  function veriAl() {
    if (MWP.D && typeof MWP.D === 'object') return Promise.resolve(MWP.D);
    var v = typeof MWP.veri === 'function' ? MWP.veri() : MWP.veri;
    if (v && typeof v.then === 'function') return v.then(function (D) { if (D && !MWP.D) MWP.D = D; return D || {}; }, function () { return {}; });
    if (v && typeof v === 'object') return Promise.resolve(v);
    return Promise.resolve({});
  }
  // Salt okunur ek bilgi (etiketler, not, telefon). Sorgu başarısız olursa kart özet verisiyle kalır.
  var EK = {};
  function ekBilgi(y, id) {
    if (!y.gql || !/^\d+$/.test(String(id))) return Promise.resolve(null);
    if (EK[id]) return EK[id];
    EK[id] = Promise.resolve().then(function () {
      return y.gql('query($id: ID!) { customer(id: $id) { tags note phone email defaultAddress { phone } } }', { id: 'gid://shopify/Customer/' + id });
    }).then(function (r) {
      var c = r && (r.customer || (r.data && r.data.customer));
      if (!c) return null;
      return { tags: c.tags || [], note: c.note || '', phone: c.phone || (c.defaultAddress && c.defaultAddress.phone) || '', email: c.email || '' };
    }).catch(function () { EK[id] = null; return null; });
    return EK[id];
  }

  /* ---------- kart içeriği ---------- */
  function satir(e, sol, sag, alt, ton) { return '<li class="mwp-k-li"><div><b>' + sol + '</b>' + (alt ? '<span>' + alt + '</span>' : '') + '</div>' + (sag ? '<span class="pill pill-' + (ton || 'info') + '">' + sag + '</span>' : '') + '</li>'; }
  function bolum(bas, ic, sag) { return '<section class="mwp-k-s"><div class="mwp-k-sh"><h3 class="disp">' + bas + '</h3>' + (sag || '') + '</div>' + ic + '</section>'; }
  function tonOlay(b) { return /onaylandı|Tamamlandı|Ödendi|Teslim edildi$|Programa katıldı/.test(b) ? 'y' : /^Başvuru/.test(b) ? 'g' : ''; }
  function olaylar(k, tl) {
    var E = [];
    function ek(t, b, a) { var d = tarih(t); if (d) E.push({ d: d, b: b, a: a || '' }); }
    k.ba.forEach(function (r) { ek(r[6], 'Başvuru · ' + (ROL[r[3]] || r[3] || ''), [r[4], r[5]].filter(Boolean).join(' · ')); });
    if (k.d) {
      ek(k.d[18], 'Programa katıldı', (ROL[k.d[4]] || k.d[4] || '') + (k.d[3] ? ' · kod ' + k.d[3] : ''));
      ek(k.d[17], 'Son sipariş (kod ile)', '');
      var p = String(k.d[22] || '').split(':'); if (p[0] && p[1] && !k.gn.length) ek(p[2], 'Paket ' + p[0] + ' · ' + (PK[p[1]] || p[1]), '');
    }
    k.uj.forEach(function (r) { ek(r[4], 'UGC işi ' + r[2] + ' · ' + (UJ[r[3]] || r[3]), r[5] ? tl(r[5]) : ''); });
    k.gn.forEach(function (r) { ek(r[7], 'Gönderim ' + r[2] + ' · ' + (PK[r[3]] || r[3]), r[4] ? 'Takip ' + [r[5], r[4]].filter(Boolean).join(' ') : ''); });
    k.ic.forEach(function (r) { ek(r[5], 'İçerik · ' + (IC[r[6]] || r[6]), PL[r[3]] || r[3] || ''); });
    k.mt.forEach(function (r) { ek(r[6], 'Materyal talebi · ' + (MT[r[5]] || r[5]), [r[3], r[4] ? r[4] + ' adet' : ''].filter(Boolean).join(' · ')); });
    return E.sort(function (a, b) { return b.d - a.d; });
  }

  function kartHtml(k, y, cekmece) {
    var e = y.esc, tl = y.tl;
    var d = k.d, rol = d ? d[4] : (k.ba[0] ? k.ba[0][3] : (k.uj.length ? 'ugc' : ''));
    var rolOran = [ROL[rol] || rol, d && Number(d[9]) ? '%' + d[9] : ''].filter(Boolean).join(' · ');
    var durum = d ? (d[8] || 'Aktif') : k.ba.length ? 'Başvuru' : '';
    var h = '<div class="mwp-k-h"><span class="mwp-k-av" aria-hidden="true">' + e(bas(k.ad)) + '</span><div class="mwp-k-hm"><h2 class="disp" id="' + (cekmece ? 'mwp-k-t' : 'mwp-k-t2') + '">' + e(k.ad || 'İsimsiz') + '</h2><div class="mwp-k-cip">' +
      (rolOran ? '<span class="pill pill-info">' + e(rolOran) + '</span>' : '') + (k.uj.length && rol !== 'ugc' ? '<span class="pill pill-info">UGC</span>' : '') +
      (d && d[3] ? '<span class="pill" style="background:var(--ink);color:#fff">' + e(d[3]) + '</span>' : '') + (durum ? '<span class="pill pill-success">' + e(durum) + '</span>' : '') + '</div></div>' +
      '<div class="mwp-k-act"><a class="btn" href="' + e(y.musteri(k.id)) + '" target="_top">Shopify\'da aç</a>' +
      '<button type="button" class="btn" data-mwpk-islem="kisi">İşlemler</button>' +
      (d ? '<button type="button" class="btn" data-mwpk-onizle aria-expanded="false" aria-controls="' + (cekmece ? 'mwp-k-on' : 'mwp-k-on2') + '">Panelini önizle</button>' : '') +
      '<span data-mwpk-wa></span>' +
      (k.email ? '<a class="btn" href="mailto:' + e(k.email) + '">E-posta</a>' : '') + '</div>' +
      (cekmece ? '<button type="button" class="btn btn-icon mwp-k-x" data-mwpk-kapat aria-label="Kişi kartını kapat">✕</button>' : '') + '</div>' +
      (d ? '<section class="mwp-k-on" id="' + (cekmece ? 'mwp-k-on' : 'mwp-k-on2') + '" data-mwpk-on hidden aria-label="Ortak panelinin önizlemesi"></section>' : '');

    if (d) {
      var nakit = d[5] === 'nakit', od = Number(d[23]) || 0, ona = Number(d[13]) || 0;
      var sip = Number(d[16]) || 0, iadeO = sip ? Math.round((Number(d[14]) || 0) / sip * 100) : 0;
      var kp = [['90 gün satış', tl(d[10])], ['Sipariş', String(sip)], ['Ödemeye onaylı', y.tl2(ona)], ['İade oranı', '%' + iadeO]];
      h += '<div class="mwp-k-k">' + kp.map(function (x) { return '<div><span class="eyebrow">' + e(x[0]) + '</span><b class="disp">' + e(x[1]) + '</b></div>'; }).join('') + '</div>' +
        '<p class="mwp-k-not">' + e((MOD[d[5]] || d[5] || '') + (Number(d[9]) && d[5] !== 'kazancsiz' ? ' · %' + d[9] + ' oran' : '') + ' · 90 günde ' + (Number(d[11]) || 0) + ' aktif müşteri · bekleyen ' + tl(d[12]) + (nakit ? ' · ödenen ' + tl(od) + ' · kalan ' + tl(Math.max(0, ona - od)) : '') + (d[20] ? ' · kurum ' + d[20] : '')) +
        (Number(d[19]) ? ' · <b style="color:var(--bad)">' + Number(d[19]) + ' sipariş gecikmiş</b>' : '') + '</p>';
    }

    var E0 = olaylar(k, tl);
    var sol = bolum('Geçmiş', E0.length ? '<ol class="mwp-k-tl">' + E0.slice(0, 30).map(function (o) { return '<li class="' + tonOlay(o.b) + '"><time datetime="' + o.d.toISOString().slice(0, 10) + '">' + e(kisa(o.d)) + '</time><i aria-hidden="true"></i><div><b>' + e(o.b) + '</b>' + (o.a ? '<span>' + e(o.a) + '</span>' : '') + '</div></li>'; }).join('') + '</ol>' : '<p class="mwp-k-not">Tarihli kayıt yok.</p>');

    var sag = bolum('Etiketler', '<div class="mwp-k-tags" data-mwpk-tags><span class="mwp-k-not">Yükleniyor…</span></div>') +
      bolum('Notlar', '<div data-mwpk-note><span class="mwp-k-not">Yükleniyor…</span></div><a class="btn mwp-k-tam" href="' + e(y.musteri(k.id)) + '" target="_top">Shopify\'da not ekle</a>');
    var p = d ? String(d[22] || '').split(':') : [];
    if (k.gn.length) {
      sag += bolum('Gönderimler', '<ul class="mwp-k-ul">' + k.gn.slice().sort(function (a, b) { return (tarih(b[7]) || 0) - (tarih(a[7]) || 0); }).map(function (r) {
        var tk = r[4] ? 'Takip: ' + [r[5], r[4]].filter(Boolean).join(' ') : 'Takip no henüz yok';
        return satir(e, e(r[2]), e(PK[r[3]] || r[3]), e(tk + (r[6] ? ' · sipariş ' + r[6] : '') + ' · ' + kisa(tarih(r[7]))), TON[r[3]]);
      }).join('') + '</ul>');
    } else if (p[0] && p[1]) {
      sag += bolum('Paket', '<ul class="mwp-k-ul">' + satir(e, e(p[0]), e(PK[p[1]] || p[1]), e(kisa(tarih(p[2])) + (gecen(tarih(p[2])) != null ? ' · ' + gecen(tarih(p[2])) + ' gün önce' : '')), TON[p[1]]) + '</ul>');
    }
    if (k.ba.length) {
      sag += bolum('Başvuru', '<ul class="mwp-k-ul">' + k.ba.map(function (r) {
        return satir(e, e(ROL[r[3]] || r[3] || 'Başvuru'), e(gecen(tarih(r[6])) === 0 ? 'bugün' : (gecen(tarih(r[6])) || 0) + ' gündür bekliyor'), e([r[4], r[5]].filter(Boolean).join(' · ')), 'warning') +
          '<li class="mwp-k-lia"><button type="button" class="btn btn-tertiary" data-mwpk-ba="' + e(r[0]) + '">Başvuru ayrıntısı ve karar</button></li>';
      }).join('') + '</ul>');
    }
    if (k.uj.length) {
      sag += bolum('UGC işleri', '<ul class="mwp-k-ul">' + k.uj.map(function (r) {
        var lis = tarih(r[6]);
        return satir(e, '<span class="pill" style="background:var(--ink);color:#fff">' + e(r[2]) + '</span>', e(UJ[r[3]] || r[3]), e([kisa(tarih(r[4])), Number(r[5]) ? tl(r[5]) : '', lis ? 'kullanım hakkı ' + kisa(lis) + "'e kadar" : ''].filter(Boolean).join(' · ')), TON[r[3]]) +
          '<li class="mwp-k-lia"><button type="button" class="btn btn-tertiary" data-mwpk-ugc="' + e(r[2]) + '">Durumu değiştir</button></li>';
      }).join('') + '</ul>', '<button type="button" class="btn btn-tertiary" data-mwpk-git="ugc">UGC panosu</button>');
    }
    if (k.ic.length) {
      sag += bolum('İçerikler', '<ul class="mwp-k-ul">' + k.ic.map(function (r) {
        var u = guvenliUrl(r[4]);
        return satir(e, e(PL[r[3]] || r[3] || 'İçerik') + (u ? ' · <a href="' + e(u) + '" target="_blank" rel="noopener">aç</a>' : ''), e(IC[r[6]] || r[6]), e(kisa(tarih(r[5])) + (tarih(r[7]) ? ' · hak ' + kisa(tarih(r[7])) : '')), TON[r[6]]);
      }).join('') + '</ul>');
    }
    if (k.mt.length) {
      sag += bolum('Materyal talepleri', '<ul class="mwp-k-ul">' + k.mt.map(function (r) {
        return satir(e, e([r[3] || 'Materyal', r[4] ? '× ' + r[4] : ''].filter(Boolean).join(' ')), e(MT[r[5]] || r[5]), e([r[8] ? 'No ' + r[8] : '', r[2], kisa(tarih(r[6]))].filter(Boolean).join(' · ')), TON[r[5]]);
      }).join('') + '</ul>');
    }
    if (DIZ && !DIZ.yeni) sag += '<p class="mwp-k-not">Gönderim, içerik, UGC ve materyal kayıtları saatlik özete eklendiğinde bu kartta görünür.</p>';
    h += '<div class="mwp-k-g"><div class="mwp-k-gs">' + sol + '</div><div class="mwp-k-gs">' + sag + '</div></div>';
    h += '<p class="mwp-k-not">Özet saatlik yenilenir; etiket ve not Shopify müşteri kaydından okunur.</p>';
    return h;
  }

  // Kart çizildikten sonra: etiket/not/telefon (salt okunur) ve olay dinleyicileri.
  /* ---------- Panelini önizle (yalnızca okuma: müşteri uzman.kod + uzman.ozet metafield'ları) ---------- */
  var ONZ = {};
  function onizleAl(y, id) {
    if (ONZ[id]) return ONZ[id];
    if (!y.gql) return Promise.resolve(null);
    ONZ[id] = Promise.resolve().then(function () {
      return y.gql('query($id: ID!) { customer(id: $id) { kod: metafield(namespace: "uzman", key: "kod") { value } ozet: metafield(namespace: "uzman", key: "ozet") { value } } }', { id: 'gid://shopify/Customer/' + id });
    }).then(function (r) {
      var c = r && (r.customer || (r.data && r.data.customer)); if (!c) return null;
      var oz = null; try { oz = c.ozet && c.ozet.value ? JSON.parse(c.ozet.value) : null; } catch (x) { oz = null; }
      return { kod: c.kod && c.kod.value ? String(c.kod.value).trim().toUpperCase() : '', oz: oz && typeof oz === 'object' ? oz : null };
    }).catch(function () { ONZ[id] = null; return null; });
    return ONZ[id];
  }
  function onizleHtml(k, x, y) {
    var e = y.esc, tl = y.tl, d = k.d || [];
    if (!x) return '<p class="mwp-k-not">Panel verisi okunamadı (Shopify bağlantısı yok ya da yetki yetersiz). Ortağın panelini Shopify\'daki müşteri kaydından kontrol edebilirsiniz.</p>';
    var oz = x.oz || {}, yeni = Number(oz.v) >= 2;
    var oran = yeni && typeof oz.oran === 'number' ? oz.oran : Number(d[9]) || 0;
    var sev = yeni && oz.seviye ? String(oz.seviye) : '';
    var S = (Array.isArray(oz.siparisler) ? oz.siparisler : []).map(function (a) { return { no: a.no, t: tarih(a.t), tu: Number(a.tu) || 0, kz: Number(a.kz) || 0, d: a.d || 'b' }; }).sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
    var bek = 0, ona = 0, ode = 0;
    S.forEach(function (s) { if (s.d === 'i') return; if (s.d === 'p') ode += s.kz; else if (s.d === 'o') ona += s.kz; else bek += s.kz; });
    var DS = { b: ['warning', 'Bekliyor'], o: ['info', 'Onaylı'], p: ['success', 'Ödendi'], i: ['critical', 'İade/iptal'] };
    var kp = [['Kod', x.kod || (d[3] || '—')], ['Seviye', sev || '—'], ['Oran', oran ? '%' + oran : '—'], ['Bekleyen', tl(bek)], ['Onaylı', tl(ona)], ['Ödenen', tl(ode)]];
    var h = '<div class="mwp-k-sh"><h3 class="disp">Ortağın gördüğü panel</h3><span class="pill pill-neutral">Yalnızca okuma</span></div>' +
      '<div class="mwp-k-ok">' + kp.map(function (q) { return '<div><span class="eyebrow">' + e(q[0]) + '</span><b class="disp">' + e(q[1]) + '</b></div>'; }).join('') + '</div>';
    if (S.length) {
      h += '<div class="mw-table-wrap" style="margin-top:12px"><table class="mw-table"><thead><tr><th scope="col">Tarih</th><th scope="col">Sipariş</th><th scope="col">Tutar</th><th scope="col">Kazanç</th><th scope="col">Durum</th></tr></thead><tbody>' +
        S.slice(0, 8).map(function (s) { var z = DS[s.d] || DS.b; return '<tr><td>' + e(kisa(s.t)) + '</td><td>' + e(s.no || '—') + '</td><td>' + e(tl(s.tu)) + '</td><td>' + e(y.tl2(s.kz)) + '</td><td><span class="pill pill-' + z[0] + '">' + z[1] + '</span></td></tr>'; }).join('') +
        '</tbody></table></div>' + (S.length > 8 ? '<p class="mwp-k-not" style="margin-top:6px">Son 8 sipariş gösteriliyor (toplam ' + S.length + ').</p>' : '');
    } else h += '<p class="mwp-k-not" style="margin-top:10px">' + (x.oz ? 'Panel özetinde sipariş yok.' : 'Bu ortağın panel özeti (uzman.ozet) henüz oluşmamış.') + '</p>';
    h += '<p class="mwp-k-not" style="margin-top:8px">Bu görünüm ortağın panel özetinden okunur; hiçbir şey değiştirilmez.' + (yeni ? '' : ' Özet eski sürümde; oran yönetim özetinden alındı.') + '</p>';
    return h;
  }

  function kartBagla(kok, k, y, kapatFn) {
    var e = y.esc;
    ekBilgi(y, k.id).then(function (x) {
      var tg = kok.querySelector('[data-mwpk-tags]'), nt = kok.querySelector('[data-mwpk-note]'), wa = kok.querySelector('[data-mwpk-wa]');
      if (!x) {
        if (tg) tg.innerHTML = '<span class="mwp-k-not">Etiketler Shopify müşteri kaydında.</span>';
        if (nt) nt.innerHTML = '<span class="mwp-k-not">Not okunamadı; Shopify kaydında görebilirsiniz.</span>';
        return;
      }
      if (tg) tg.innerHTML = x.tags.length ? x.tags.slice(0, 40).map(function (t) { return '<code>' + e(t) + '</code>'; }).join('') + (x.tags.length > 40 ? '<span class="mwp-k-not">+' + (x.tags.length - 40) + ' etiket</span>' : '') : '<span class="mwp-k-not">Etiket yok.</span>';
      if (nt) nt.innerHTML = x.note ? '<div class="mwp-k-nkut">' + e(x.note).replace(/\n/g, '<br>') + '</div>' : '<span class="mwp-k-not">Not yok.</span>';
      var tel = String(x.phone || '').replace(/\D/g, '');
      if (wa && tel.length >= 10) wa.outerHTML = '<a class="btn" style="background:var(--ok);border-color:var(--ok);color:#fff" href="https://wa.me/' + e(tel) + '" target="_blank" rel="noopener">WhatsApp</a>';
      if (!k.email && x.email) { var act = kok.querySelector('.mwp-k-act'); if (act) act.insertAdjacentHTML('beforeend', '<a class="btn" href="mailto:' + e(x.email) + '">E-posta</a>'); }
    });
    kok.addEventListener('click', function (ev) {
      var t = ev.target; if (!t.closest) return;
      if (kapatFn && (t === kok || t.closest('[data-mwpk-kapat]'))) { kapatFn(); return; }
      var b;
      if ((b = t.closest('[data-mwpk-onizle]'))) {
        var on = kok.querySelector('[data-mwpk-on]'); if (!on) return;
        var ac = on.hidden; on.hidden = !ac; b.setAttribute('aria-expanded', ac ? 'true' : 'false'); b.textContent = ac ? 'Önizlemeyi kapat' : 'Panelini önizle';
        if (ac && !on.getAttribute('data-yuklu')) {
          on.innerHTML = '<p class="mwp-k-not">Panel verisi okunuyor…</p>';
          onizleAl(y, k.id).then(function (x) { on.innerHTML = onizleHtml(k, x, y); if (x) on.setAttribute('data-yuklu', '1'); });
        }
        return;
      }
      if ((b = t.closest('[data-mwpk-islem]'))) { if (kapatFn) kapatFn(); y.islemAc({ is: 'kisi', id: k.id }); return; }
      if ((b = t.closest('[data-mwpk-ugc]'))) { if (kapatFn) kapatFn(); y.islemAc({ is: 'ugcis', id: k.id, kod: b.getAttribute('data-mwpk-ugc') }); return; }
      if ((b = t.closest('[data-mwpk-ba]'))) { try { sessionStorage.setItem('mwp-basvuru-sec', b.getAttribute('data-mwpk-ba')); } catch (x) {} if (kapatFn) kapatFn(); y.git('basvurular', { id: b.getAttribute('data-mwpk-ba') }); return; }
      if ((b = t.closest('[data-mwpk-git]'))) { if (kapatFn) kapatFn(); y.git(b.getAttribute('data-mwpk-git')); return; }
    });
  }

  /* ---------- stil ---------- */
  var CSS = '<style id="mwp-kisi-css">' +
    '.mwp-k-adl{cursor:pointer}.mwp-k-adl:focus-visible{outline:2px solid var(--brand);outline-offset:2px;border-radius:4px}' +
    '.mwp-k{position:fixed;inset:0;background:rgba(29,10,44,.38);z-index:60;display:flex;justify-content:flex-end}' +
    '.mwp-k-p{width:min(920px,100%);height:100%;overflow:auto;background:#fff;padding:28px;display:flex;flex-direction:column;gap:20px;box-shadow:-12px 0 40px rgba(29,10,44,.18)}' +
    '.mwp-k-h{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.mwp-k-hm{flex:1 1 240px;min-width:0}.mwp-k-h h2{margin:0;font-size:26px;font-weight:700;line-height:1.15}' +
    '.mwp-k-av{flex:none;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:#fff;font-weight:800;font-size:18px}' +
    '.mwp-k-cip{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}' +
    '.mwp-k-act{display:flex;flex-wrap:wrap;gap:8px}.mwp-k-act .btn{padding:8px 16px}' +
    '.mwp-k-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.mwp-k-k div{background:var(--s2);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:2px}.mwp-k-k .eyebrow{color:var(--muted)}.mwp-k-k b{font-size:22px}' +
    '.mwp-k-not{margin:0;color:var(--muted);font-size:13px}' +
    '.mwp-k-g{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:28px;align-items:start}.mwp-k-gs{display:flex;flex-direction:column;gap:18px;min-width:0}' +
    '.mwp-k-sh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.mwp-k-sh h3{margin:0;font-size:18px;font-weight:600}' +
    '.mwp-k-tl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:18px}.mwp-k-tl li{display:grid;grid-template-columns:64px 14px 1fr;gap:10px;align-items:start;font-size:14px}' +
    '.mwp-k-tl time{color:var(--muted);font-size:12.5px;padding-top:1px}.mwp-k-tl i{width:10px;height:10px;border-radius:50%;background:var(--accent);margin-top:5px}.mwp-k-tl li.y i{background:var(--ok)}.mwp-k-tl li.g i{background:var(--muted)}.mwp-k-tl b{display:block}.mwp-k-tl span{display:block;color:var(--muted);font-size:12.5px}' +
    '.mwp-k-tags{display:flex;flex-wrap:wrap;gap:6px}.mwp-k-tags code{font:700 12px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--s2);color:var(--brand-strong);border-radius:999px;padding:3px 10px}' +
    '.mwp-k-nkut{background:var(--hl-soft);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.5}.mwp-k-tam{width:100%;margin-top:10px}' +
    '.mwp-k-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.mwp-k-li{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;font-size:14px}.mwp-k-li span:not(.pill){display:block;font-size:12.5px;color:var(--muted)}.mwp-k-lia{margin:-4px 0 4px}.mwp-k-lia .btn{padding:4px 10px;font-size:13px}' +
    '.mwp-k-x{margin-left:auto}' +
    '.mwp-k-on{border:1px solid var(--line);border-radius:18px;padding:16px 18px;background:var(--s2)}.mwp-k-ok{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}.mwp-k-ok div{background:#fff;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}.mwp-k-ok .eyebrow{color:var(--muted)}.mwp-k-ok b{font-size:17px;overflow-wrap:anywhere}.mwp-k-on .mw-table td:first-child{min-width:0}' +
    '@media (max-width:799px){.mwp-k-ok{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
    /* Ortaklar sayfası (liste + kart) */
    '.mwp-o{display:flex;flex-direction:column;gap:20px}.mwp-o-g{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);gap:20px;align-items:start}' +
    '.mwp-o-ara{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 14px;min-width:260px}.mwp-o-ara input{border:0;outline:0;background:none;width:100%}' +
    '.mwp-o-l tbody tr{cursor:pointer}.mwp-o-l tbody tr.on td{background:var(--s2)}.mwp-o-l tbody tr.on td:first-child{box-shadow:inset 3px 0 0 var(--accent)}.mwp-o-l td b{display:block}.mwp-o-l td small{color:var(--muted)}' +
    '.mwp-o .mw-table-wrap{margin:0}.mwp-o-l td:first-child{min-width:0}.mwp-o-l td,.mwp-o-l th{padding-left:14px!important;padding-right:14px!important}.mwp-o-k{padding:24px;display:flex;flex-direction:column;gap:20px;min-width:0}' +
    '@media (max-width:1100px){.mwp-o-g{grid-template-columns:1fr}}' +
    '@media (max-width:799px){.mwp-k-g{grid-template-columns:1fr}.mwp-k-k{grid-template-columns:1fr 1fr}.mwp-k-p{padding:18px}.mwp-k-act{flex:1 1 100%}.mwp-k-x{order:-1;margin-left:auto}.mwp-k-hm{flex:1 1 0}}' +
    '</style>';
  function stil() { if (!document.getElementById('mwp-kisi-css')) document.head.insertAdjacentHTML('beforeend', CSS); }

  /* ---------- çekmece ---------- */
  var acan = null;
  function kapat() {
    var w = document.querySelector('.mwp-k'); if (!w) return;
    w.remove(); document.removeEventListener('keydown', tus, true);
    if (acan && document.contains(acan) && acan.focus) acan.focus();
    acan = null;
  }
  function tus(ev) {
    var w = document.querySelector('.mwp-k'); if (!w) return;
    if (ev.key === 'Escape') { ev.stopPropagation(); kapat(); return; }
    if (ev.key !== 'Tab') return;
    var f = [].slice.call(w.querySelectorAll('a[href],button,[tabindex]:not([tabindex="-1"])')).filter(function (x) { return !x.disabled; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); }
  }
  function kisiAc(id, kaynak, y0) {
    id = String(id || ''); if (!id) return;
    var y = Y(y0); stil();
    var eski = document.querySelector('.mwp-k'); if (eski) eski.remove(); else acan = kaynak || document.activeElement;
    var w = document.createElement('div');
    w.className = 'mwp-k'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'mwp-k-t');
    w.innerHTML = '<div class="mwp-k-p"><p class="mwp-k-not">Yükleniyor…</p></div>';
    document.body.appendChild(w);
    document.removeEventListener('keydown', tus, true); document.addEventListener('keydown', tus, true);
    w.addEventListener('click', function (ev) { if (ev.target === w) kapat(); });
    veriAl().then(function (D) {
      if (!document.contains(w)) return;
      var Z = dizin(D || {}), k = Z.K[id];
      if (!k) { k = { id: id, d: null, ba: [], uj: [], gn: [], ic: [], mt: [], ad: 'Kayıt', email: '' }; }
      var p = w.querySelector('.mwp-k-p');
      p.innerHTML = kartHtml(k, y, true);
      kartBagla(p, k, y, kapat);
      var x = p.querySelector('[data-mwpk-kapat]'); if (x) x.focus();
    });
  }

  /* ---------- Ortaklar sayfası: liste + kart ---------- */
  function sayfaCiz(kap, D, y) {
    D = D || {}; MWP.D = MWP.D || D; SON_Y = y; stil();
    var e = y.esc, Z = dizin(D);
    var ortak = (D.d || []).map(function (r) { return Z.K[String(r[0])]; }).filter(Boolean).sort(function (a, b) { return (Number(b.d[10]) || 0) - (Number(a.d[10]) || 0); });
    var secili = null; try { secili = sessionStorage.getItem('mwp-kisi-sec'); } catch (x) {}
    if (!secili || !Z.K[secili]) secili = ortak[0] ? ortak[0].id : null;
    var q = '';
    function liste() {
      var n = norm(q);
      var L = ortak.filter(function (k) { return !n || norm([k.ad, k.d[3], k.email].join(' ')).indexOf(n) > -1; });
      return L.length ? L.map(function (k) {
        var rol = [ROL[k.d[4]] || k.d[4], k.uj.length && k.d[4] !== 'ugc' ? 'UGC' : ''].filter(Boolean).join(' · ');
        return '<tr data-mwpo="' + e(k.id) + '" tabindex="0"' + (k.id === secili ? ' class="on" aria-selected="true"' : '') + '><td><b>' + e(k.ad) + '</b><small>' + e(k.d[3] || '—') + '</small></td><td>' + e(rol) + '</td><td class="num">' + e(y.tl(k.d[10])) + '</td></tr>';
      }).join('') : '<tr><td colspan="3" class="muted">Eşleşen ortak yok.</td></tr>';
    }
    kap.innerHTML = '<div class="mwp-o"><div class="mw-head"><div><h1 class="mw-h1 disp">Ortaklar</h1><p class="mw-lead">Bir isme tıklayın; o ortakla ilgili her şey sağdaki kartta açılır.</p></div>' +
      '<label class="mwp-o-ara"><span aria-hidden="true">⌕</span><span class="sr">Ortak ara</span><input type="search" data-mwpo-ara placeholder="Ad, kod veya e-posta"></label></div>' +
      '<div class="mwp-o-g"><section class="card mw-p0" aria-label="Ortak listesi"><div class="mw-table-wrap"><table class="mw-table mwp-o-l"><thead><tr><th scope="col">Ortak</th><th scope="col">Rol</th><th class="num" scope="col">90 gün</th></tr></thead><tbody data-mwpo-l>' + liste() + '</tbody></table></div></section>' +
      '<section class="card mwp-o-k" data-mwpo-k aria-live="polite"></section></div></div>';
    var kk = kap.querySelector('[data-mwpo-k]');
    function goster(id) {
      secili = id; try { sessionStorage.setItem('mwp-kisi-sec', id); } catch (x) {}
      [].slice.call(kap.querySelectorAll('tr[data-mwpo]')).forEach(function (tr) { var on = tr.getAttribute('data-mwpo') === id; tr.classList.toggle('on', on); if (on) tr.setAttribute('aria-selected', 'true'); else tr.removeAttribute('aria-selected'); });
      var k = Z.K[id];
      if (!k) { kk.innerHTML = '<p class="mwp-k-not">Ortak seçin.</p>'; return; }
      var yeni = kk.cloneNode(false); kk.parentNode.replaceChild(yeni, kk); kk = yeni; // eski dinleyicileri at
      kk.innerHTML = kartHtml(k, y, false);
      kartBagla(kk, k, y, null);
    }
    if (secili) goster(secili); else kk.innerHTML = '<p class="mwp-k-not">Özette ortak yok.</p>';
    kap.querySelector('[data-mwpo-ara]').addEventListener('input', function (ev) { q = ev.target.value; kap.querySelector('[data-mwpo-l]').innerHTML = liste(); });
    kap.querySelector('[data-mwpo-l]').addEventListener('click', function (ev) { var tr = ev.target.closest && ev.target.closest('tr[data-mwpo]'); if (tr) goster(tr.getAttribute('data-mwpo')); });
    kap.querySelector('[data-mwpo-l]').addEventListener('keydown', function (ev) { if (ev.key !== 'Enter' && ev.key !== ' ') return; var tr = ev.target.closest && ev.target.closest('tr[data-mwpo]'); if (tr) { ev.preventDefault(); goster(tr.getAttribute('data-mwpo')); } });
  }

  /* ---------- uygulama genelinde: [data-kisi] ve müşteri bağlantıları ---------- */
  function tara() {
    var D = MWP.D; if (!D || typeof D !== 'object') return;
    var Z = dizin(D);
    [].slice.call(document.querySelectorAll('.mw-table a[href^="shopify:admin/customers/"]:not([data-kisi])')).forEach(function (a) {
      if (a.closest('.mwp-k') || a.closest('.mwp-o-k')) return;
      var id = String(a.getAttribute('href')).split('/').pop().split('?')[0];
      if (!/^\d+$/.test(id) || !Z.K[id]) return;
      a.setAttribute('data-kisi', id); a.classList.add('mwp-k-adl'); a.setAttribute('title', 'Kişi kartını aç');
    });
  }
  var bekle = 0;
  function sonra() { if (bekle) return; bekle = setTimeout(function () { bekle = 0; tara(); }, 60); }

  function bagla() {
    if (MWP.__kisiBagli) return; MWP.__kisiBagli = 1;
    // Yakalama evresi: [data-kisi] taşıyan öğe kişi kartını açar (içindeki başka bağlantılar kendi işini yapar).
    document.addEventListener('click', function (ev) {
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; // yeni sekmede açma isteğine dokunma
      var el = ev.target.closest && ev.target.closest('[data-kisi]'); if (!el) return;
      if (el.closest('.mwp-k')) return;
      var link = ev.target.closest('a[href]'); if (link && link !== el && el.contains(link)) return;
      ev.preventDefault(); ev.stopPropagation();
      kisiAc(el.getAttribute('data-kisi'), el);
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var el = ev.target; if (!el || !el.getAttribute || !el.hasAttribute('data-kisi') || /^(A|BUTTON)$/.test(el.tagName) || el.closest('.mwp-k')) return;
      ev.preventDefault(); ev.stopPropagation(); kisiAc(el.getAttribute('data-kisi'), el);
    }, true);
    var hedef = document.getElementById('app') || document.body;
    try { new MutationObserver(sonra).observe(hedef, { childList: true, subtree: true }); } catch (x) {}
    sonra();
  }

  MWP.kisiAc = function (id, kaynak) { kisiAc(id, kaynak); };
  MWP.kisiKapat = kapat;
  MWP.kisiTara = tara;
  MWP.sayfalar['kisi-cekmece'] = { baslik: 'Ortaklar', ciz: sayfaCiz };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bagla); else bagla();
})();
