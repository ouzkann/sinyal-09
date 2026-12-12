// Kurgu seçimi: TEK YER. Varsayılan 'ilk_gece' (bugünkü oyun; data/scenario.js). ?kurgu=motor_test görsel/motor denemesi için
// küçük, puanlamasız bir paketi açar (kurgu/motor_test/). Bu dosya ve kurgu/ klasörü yayın paketine girmez (tools/build.py PAKET_DISI).
(function (S9) {
  'use strict';
  const q = /[?&]kurgu=([\w]+)/.exec(location.search);
  S9.KURGU = q ? q[1] : 'ilk_gece';
  if (S9.KURGU === 'motor_test') {
    document.write('<script src="kurgu/motor_test/data/veri.js"><\/script>');
    document.write('<script src="kurgu/motor_test/view/motor_test.js"><\/script>');
  }
})(window.S9 = window.S9 || {});
