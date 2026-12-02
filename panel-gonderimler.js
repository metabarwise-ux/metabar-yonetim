/* Metabar Wise Yönetim — Gönderimler (P7, Gonderim.dc.html).
   Veri: uzman.yonetim özeti. gn: [musteriId, ad, paket, durum, takipNo, kargoFirma, siparisNo, tarih] (tüm paketler);
   yoksa d[22] "PAKET:durum:tarih" (yalnız son paket). Materyal talepleri ayrı sayfadadır (y.git('materyal')).
   Bu sayfa veri yazmaz: durum, takip no ve 0 TL sipariş y.islemAc ile İşlemler ekranında uygulanır. */
(function () {
  'use strict';
  window.MWP = window.MWP || { sayfalar: {} };
  window.MWP.sayfalar = window.MWP.sayfalar || {};

  var PAKET = [{ k: 'PS1', ad: 'Protein Şase' }, { k: 'PC1', ad: 'Proteinli Çorba' }, { k: 'VT1', ad: 'Vitamin Tablet' }, { k: 'KL1', ad: 'Kolajen' }];
  var GUN = 864e5;
  // durum: [etiket, adım (1-5: talep, onay, kargo, teslim, tamam), pill tonu] — etiketler influencer paneliyle aynı
  var DUR = {
    onay: ['Onaylandı', 2, 'info'], kargo: ['Kargoda', 3, 'info'], teslim: ['Teslim · içerik bekleniyor', 4, 'warning'],
    gecikti: ['Paylaşım süresi doldu', 4, 'critical'], tamam: ['Tamamlandı', 5, 'success'], ihlal: ['Sözleşme ihlali', 4, 'critical']
  };
  var FILTRE = [['tum', 'Tümü'], ['onay', 'Onaylandı'], ['kargo', 'Kargoda'], ['teslim', 'İçerik bekleniyor'], ['gecikti', 'Süre doldu'], ['ihlal', 'İhlal'], ['tamam', 'Tamamlandı']];
  var ADIM = ['Talep', 'Onay', 'Kargo', 'Teslim', 'Tamam'];
  var S = { filtre: 'tum' };

  function tarih(t) { if (!t) return null; var d = new Date(String(t).length <= 10 ? t + 'T12:00:00' : t); return isNaN(d) ? null : d; }
  function gunFark(t) { var d = tarih(t); return d ? Math.max(0, Math.floor((Date.now() - d) / GUN)) : null; }
  function rolGrup(r) { r = String(r || '').toLowerCase(); if (r === 'hekim' || r === 'klinik' || r === 'kurum') return 'kurum'; if (r === 'ugc') return 'ugc'; if (r === 'influencer') return 'influencer'; return 'diyetisyen'; }
  function paketBul(k) { return PAKET.filter(function (x) { return String(x.k).toUpperCase() === String(k).toUpperCase(); })[0]; }
  function paketAd(k) { var p = paketBul(k); return p ? p.ad : k; }
  function paketGun(k) { var p = paketBul(k); return (p && Number(p.gun)) || 14; }

  function liste(D) {
    var ROW = {}; (D.d || []).forEach(function (r) { ROW[String(r[0])] = r; });
    var map = {}, L = [];
    function ekle(id, pk) {
      var k = id + '|' + String(pk).toUpperCase(); if (map[k]) return map[k];
      var r = ROW[id] || [];
      var o = { id: id, pk: String(pk).toUpperCase(), ad: r[1] || String(r[2] || '').split('@')[0] || '', email: r[2] || '', kod: r[3] || '', rol: r[4] || 'influencer', takip: '', firma: '', sip: '', dur: '', t: '' };
      map[k] = o; L.push(o); return o;
    }
    (D.gn || []).forEach(function (g) {
      if (!g || !g[2]) return;
      var o = ekle(String(g[0]), g[2]);
      o.ad = o.ad || g[1] || 'İsimsiz'; o.dur = g[3] || o.dur; o.takip = g[4] || ''; o.firma = g[5] || ''; o.sip = g[6] || ''; o.t = g[7] || '';
    });
    (D.d || []).forEach(function (r) {
      var p = String(r[22] || '').split(':'); if (!p[0] || !p[1]) return;
      var o = ekle(String(r[0]), p[0]);
      if (!o.dur) { o.dur = p[1]; o.t = p[2] || ''; } // gn varsa onun durumu esas
    });
    L.forEach(function (o) { o.g = rolGrup(o.rol); o.gun = gunFark(o.t); o.acil = o.dur === 'gecikti' || o.dur === 'ihlal'; o.ad = o.ad || 'İsimsiz'; });
    var sira = { gecikti: 0, ihlal: 1, onay: 2, kargo: 3, teslim: 4, tamam: 5 };
    L.sort(function (a, b) { return ((sira[a.dur] != null ? sira[a.dur] : 9) - (sira[b.dur] != null ? sira[b.dur] : 9)) || ((b.gun == null ? -1 : b.gun) - (a.gun == null ? -1 : a.gun)); });
    return L;
  }
  function kalanGun(x) { if (x.dur !== 'teslim' && x.dur !== 'gecikti') return null; var g = gunFark(x.t); return g == null ? null : paketGun(x.pk) - g; }

  var CSS = '<style id="mwp-gonderimler-css">' +
    '.mwpg{display:flex;flex-direction:column;gap:20px}' +
    '.mwpg-ust{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px 20px}.mwpg-ust p{margin:0;max-width:700px}' +
    '.mwp-seg{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:999px;background:#fff}.mwp-seg button{border:0;background:none;border-radius:999px;padding:7px 16px;font-weight:700;font-size:13.5px;cursor:pointer;color:var(--ink)}.mwp-seg button[aria-pressed=true]{background:var(--ink);color:#fff}' +
    '.mwpg-ch{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:20px 24px 12px}.mwpg-ch .mw-h2{padding:0!important}' +
    '.mwpg-oz{display:flex;flex-wrap:wrap;gap:6px}' +
    '.mwpg-f{display:flex;flex-wrap:wrap;gap:8px;padding:0 24px 12px}.mwpg-fb{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 13px;font-weight:700;font-size:12.5px;color:var(--brand-strong);cursor:pointer}.mwpg-fb[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}' +
    '.mwpg .mw-table-wrap{margin:0}.mwpg-t td{vertical-align:middle}.mwpg-t td:last-child,.mwpg-t th:last-child{text-align:right}.mwpg-t tr.is-onay td{background:#faf5ff}.mwpg-t tr.is-acil td{background:#fff8f7}' +
    '.mwpg-ad{border:0;background:none;padding:0;font:inherit;text-align:left;cursor:pointer;color:var(--ink);display:flex;flex-direction:column}.mwpg-ad b{font-size:14px}.mwpg-ad:hover b{text-decoration:underline}.mwpg-ad span{font-size:12.5px;color:var(--muted)}' +
    '.mwpg-st{display:flex;gap:4px;margin:0 0 6px}.mwpg-st i{flex:0 0 36px;height:5px;border-radius:99px;background:var(--brand-soft)}.mwpg-st i.on{background:var(--accent)}.mwpg-st.is-bad i.on{background:var(--bad)}' +
    '.mwpg-no{border:0;background:none;padding:0;text-align:left;font:500 14px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.03em;color:var(--ink);cursor:copy}.mwpg-no small{display:block;font:500 11.5px "Plus Jakarta Sans",sans-serif;color:var(--muted);letter-spacing:0}' +
    '.mwpg-in{width:150px;max-width:100%;min-height:40px;border:1px solid var(--line-strong);border-radius:12px;padding:0 12px;background:#fff}' +
    '.mwpg-a{display:inline-flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.mwpg-a .btn{padding:8px 15px;font-size:13.5px}' +
    '.mwpg-n{margin:0;padding:14px 24px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted)}' +
    '.mwpg-bos{padding:28px 24px;text-align:center;color:var(--muted)}.mwpg-bos b{display:block;color:var(--ink);margin-bottom:4px}' +
    '@media (max-width:640px){.mwpg-t,.mwpg-t tbody{display:block}.mwpg-t thead{display:none}.mwpg-t tr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 10px;padding:14px 16px;border-bottom:1px solid var(--line)}.mwpg-t td{display:block;border:0!important;padding:0!important;text-align:left!important}.mwpg-t td:nth-child(2),.mwpg-t td:nth-child(5){grid-column:1/-1}.mwpg-t tr.is-onay{background:#faf5ff}.mwpg-t tr.is-acil{background:#fff8f7}.mwpg-t tr td{background:none!important}.mwpg-a{justify-content:flex-start}.mwpg-in{width:100%}.mwpg-st i{flex-basis:28px}.mwpg-ch,.mwpg-n{padding-left:16px;padding-right:16px}.mwpg-f{padding:0 16px 10px}}' +
    '</style>';

  function ciz(kap, D, y) {
    if (!document.getElementById('mwp-gonderimler-css')) document.head.insertAdjacentHTML('beforeend', CSS);
    D = D || {};
    var esc = y.esc;
    var rol = y.rol ? y.rol() : 'tum';
    var TUM = liste(D).filter(function (x) { return rol === 'tum' || x.g === rol; });
    var say = { tum: TUM.length }; TUM.forEach(function (x) { say[x.dur] = (say[x.dur] || 0) + 1; });
    if (S.filtre !== 'tum' && !say[S.filtre]) S.filtre = 'tum';
    var gor = TUM.filter(function (x) { return S.filtre === 'tum' || x.dur === S.filtre; });
    var doluyor = TUM.filter(function (x) { var k = kalanGun(x); return x.dur === 'teslim' && k != null && k >= 0 && k <= 3; }).length;
    var takipsiz = TUM.filter(function (x) { return (x.dur === 'kargo' || x.dur === 'teslim') && !x.takip; }).length;
    var mtN = Array.isArray(D.mt) ? D.mt.filter(function (m) { return String(m[5] || '') !== 'teslim'; }).length : null;

    var oz = [];
    if (say.gecikti) oz.push('<span class="pill pill-critical">' + say.gecikti + ' paylaşım süresi doldu</span>');
    if (doluyor) oz.push('<span class="pill pill-critical">' + doluyor + ' paylaşım süresi doluyor</span>');
    if (say.ihlal) oz.push('<span class="pill pill-critical">' + say.ihlal + ' sözleşme ihlali</span>');
    if (say.onay) oz.push('<span class="pill pill-info">' + say.onay + ' kargolanacak</span>');

    var h = '<div class="mwpg">' +
      '<div class="mwpg-ust"><p class="muted">Influencer paketleri ve hekim / kurum materyalleri. Takip numarası girildiğinde kargo kaydı hazırlanır, paylaşım süresi teslimle başlar.</p>' +
      '<div class="mwp-seg" role="group" aria-label="Bölüm"><button type="button" aria-pressed="true" data-gn-bol="paket">Ürün paketleri ' + TUM.length + '</button><button type="button" aria-pressed="false" data-gn-bol="materyal">Materyal' + (mtN != null ? ' ' + mtN : '') + '</button></div></div>';

    h += '<section class="card mw-section mw-p0" aria-label="Ürün paketleri"><div class="mwpg-ch"><h2 class="mw-h2 disp">Ürün paketleri</h2>' + (oz.length ? '<div class="mwpg-oz">' + oz.join('') + '</div>' : '') + '</div>';
    if (!TUM.length) {
      h += '<div class="mwpg-bos"><b>Gönderim yok</b>Yeni paket talebi onaylandığında burada talepten içeriğe kadar izlenir.</div>';
    } else {
      if (TUM.length > 6) h += '<div class="mwpg-f" role="group" aria-label="Gönderim durumu">' + FILTRE.filter(function (f) { return f[0] === 'tum' || say[f[0]]; }).map(function (f) { return '<button type="button" class="mwpg-fb" data-gn-f="' + f[0] + '" aria-pressed="' + (S.filtre === f[0]) + '">' + f[1] + ' ' + say[f[0]] + '</button>'; }).join('') + '</div>';
      h += '<div class="mw-table-wrap"><table class="mw-table mwpg-t"><thead><tr><th>Ortak · paket</th><th>Talep → tamam</th><th>Kargo takip</th><th>Paylaşıma kalan</th><th>İşlem</th></tr></thead><tbody>' + gor.map(function (x) { return satir(x, y); }).join('') + '</tbody></table></div>';
    }
    var notlar = ['“0 TL sipariş aç”, İşlemler ekranında %100 indirimli taslak sipariş hazırlar; siparişi Shopify’da kontrol edip siz oluşturursunuz. Takip numarasını kutuya yazıp Enter’a basınca İşlemler ekranında kaydedilir.'];
    if (!D.gn) notlar.push('Özette yalnız her ortağın son paketi var; tüm paketler, takip ve sipariş numaraları Akış 4 güncellenince görünür.');
    else if (takipsiz) notlar.push(takipsiz + ' gönderimde takip numarası kayıtlı değil.');
    if (D.kes) notlar.push('Özet büyüdüğü için eski kayıtlar listeden çıkarıldı.');
    h += '<p class="mwpg-n">' + notlar.map(esc).join(' ') + '</p></section></div>';
    kap.innerHTML = h;

    function bul(key) { return TUM.filter(function (x) { return x.id + '|' + x.pk === key; })[0]; }
    function islem(x, o) { var b = { id: x.id, paket: x.pk, kaynak: 'Gönderimler' }; Object.keys(o).forEach(function (k) { b[k] = o[k]; }); y.islemAc(b); }

    kap.onclick = function (e) {
      var t = e.target; if (!t.closest) return;
      var bl = t.closest('[data-gn-bol]'); if (bl) { if (bl.getAttribute('data-gn-bol') === 'materyal' && y.git) y.git('materyal'); return; }
      var f = t.closest('[data-gn-f]'); if (f) { S.filtre = f.getAttribute('data-gn-f'); ciz(kap, D, y); return; }
      var k = t.closest('[data-gn-kisi]'); if (k) { if (y.kisiAc) y.kisiAc(k.getAttribute('data-gn-kisi')); return; }
      var kp = t.closest('[data-gn-kopya]'); if (kp) { y.kopyala(kp.getAttribute('data-gn-kopya')); return; }
      var a = t.closest('[data-gn-is]'); if (!a) return;
      var x = bul(a.getAttribute('data-gn-key')); if (!x) return;
      var is = a.getAttribute('data-gn-is');
      if (is === 'siparis') islem(x, { is: 'siparis' });
      else if (is === 'kargo') {
        var inp = kap.querySelector('[data-gn-tin="' + cssKey(x) + '"]'), v = inp ? inp.value.trim() : '';
        islem(x, v ? { is: 'paket', durum: 'kargo', takip: v } : { is: 'paket', durum: 'kargo' });
      }
      else if (is === 'teslim') islem(x, { is: 'paket', durum: 'teslim' });
      else if (is === 'tamam') islem(x, { is: 'paket', durum: 'tamam' });
      else if (is === 'hatirlat') {
        var ilk = String(x.ad || '').split(' ')[0], kg = kalanGun(x);
        y.kopyala('Merhaba ' + ilk + ',\n\n' + paketAd(x.pk) + ' paketiniz teslim edildi. Paylaşımınızı ' + (kg != null && kg >= 0 ? (kg === 0 ? 'bugün' : kg + ' gün içinde') : 'en kısa sürede') + ' yapıp bağlantısını bize iletebilir misiniz?' + (x.kod ? ' Paylaşımda kodunuzu (' + x.kod + ') kullanmayı unutmayın.' : '') + '\n\nTeşekkürler,\nMetabar Wise');
        if (y.toast) y.toast('Hatırlatma mesajı kopyalandı');
      }
      else if (is === 'icerik' && y.git) y.git('icerik');
    };
    kap.onkeydown = function (e) {
      var i = e.target.closest && e.target.closest('[data-gn-tin]'); if (!i || e.key !== 'Enter') return;
      e.preventDefault(); var v = i.value.trim(); if (!v) return;
      var x = bul(i.getAttribute('data-gn-tin')); if (x) islem(x, { is: 'kargo', takip: v });
    };
  }
  function cssKey(x) { return (x.id + '|' + x.pk).replace(/"/g, ''); }

  function satir(x, y) {
    var esc = y.esc, key = esc(x.id + '|' + x.pk);
    var d = DUR[x.dur] || [x.dur || '—', 1, 'neutral'];
    var adim = '<div class="mwpg-st' + (d[2] === 'critical' ? ' is-bad' : '') + '" aria-hidden="true">' + ADIM.map(function (a, i) { return '<i class="' + (i < d[1] ? 'on' : '') + '" title="' + a + '"></i>'; }).join('') + '</div>';
    var dt = tarih(x.t);
    var durum = adim + '<span class="pill pill-' + d[2] + '"' + (dt ? ' title="' + esc(dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) + '"' : '') + '>' + esc(d[0]) + '</span>';
    var takip;
    if (x.takip) takip = '<button type="button" class="mwpg-no" data-gn-kopya="' + esc(x.takip) + '" title="Kopyala">' + esc(x.takip) + (x.firma ? '<small>' + esc(x.firma) + '</small>' : '') + '</button>';
    else if (x.dur === 'onay' || x.dur === 'kargo' || x.dur === 'teslim') takip = '<input class="mwpg-in" type="text" inputmode="numeric" placeholder="Takip no" aria-label="' + esc(x.ad) + ' ' + esc(x.pk) + ' takip no (Enter ile İşlemler’de kaydet)" data-gn-tin="' + key + '">';
    else takip = '—';
    var kg = kalanGun(x), kalan;
    if (x.dur === 'gecikti' || (kg != null && kg < 0)) kalan = '<span class="pill pill-critical">Süre doldu</span>';
    else if (kg != null) kalan = '<span class="pill ' + (kg <= 3 ? 'pill-critical' : 'pill-info') + '">' + (kg === 0 ? 'Son gün' : kg + ' gün') + '</span>';
    else if (x.dur === 'kargo') kalan = 'Teslimde başlar';
    else kalan = '—';
    function b(t, is, pri) { return '<button type="button" class="btn' + (pri ? ' btn-primary' : '') + '" data-gn-is="' + is + '" data-gn-key="' + key + '">' + t + '</button>'; }
    var is = '';
    if (x.dur === 'onay') is = (x.sip ? '' : b('0 TL sipariş aç', 'siparis')) + b('Kargoya verildi', 'kargo', 1);
    else if (x.dur === 'kargo') is = b('Teslim edildi', 'teslim');
    else if (x.dur === 'teslim' || x.dur === 'gecikti') is = b('İçerik geldi', 'tamam') + b('Hatırlat', 'hatirlat', 1);
    else if (x.dur === 'tamam') is = b('İçeriği aç', 'icerik');
    else if (x.dur === 'ihlal') is = '<a class="btn" href="' + esc(y.musteri(x.id)) + '" target="_top">Kaydı aç</a>';
    return '<tr' + (x.acil ? ' class="is-acil"' : x.dur === 'onay' ? ' class="is-onay"' : '') + '><td><button type="button" class="mwpg-ad" data-gn-kisi="' + esc(x.id) + '"><b>' + esc(x.ad) + '</b><span>' + esc(paketAd(x.pk)) + ' · ' + esc(x.pk) + (x.sip ? ' · ' + esc(x.sip) : '') + '</span></button></td>' +
      '<td>' + durum + '</td><td>' + takip + '</td><td>' + kalan + '</td>' +
      '<td><div class="mwpg-a">' + is + '</div></td></tr>';
  }

  window.MWP.sayfalar.gonderimler = { baslik: 'Gönderimler', ciz: ciz, _liste: liste };
})();
