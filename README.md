# Konak Walk (v0.1)
## Yayınlama
1. Klasörün içindekileri bir GitHub deposuna yükleyin.
2. Render → New → Blueprint → depoyu seçin (render.yaml okunur).
Derleme sırasında OSM verisi Overpass API'den indirilir. Overpass yanıt vermezse derleme hata verir; yeniden deploy edin.
Yerelde: `npm install && npm run build && npm start` → http://localhost:3000

Kontroller: WASD + fare (Shift hızlı yürüyüş); telefonda sol joystick + sağ tarafı sürükleme.

## Gerçek veri / yaklaşık olan
- OSM'den: bina ayak izleri, sokaklar, varsa yükseklik/kat, ağaç ve lambalar.
- Yaklaşık: yüksekliği olmayan binalar, tüm cepheler, çatılar, yol genişlikleri, Saat Kulesi, Yalı Camii, taş han cephesi.
- Yok: arazi yüksekliği (zemin düz), OSM'de olmayan ağaç/lamba, bina iç avluları.
- Sınır: BBOX (scripts/fetch-osm.mjs). Kemeraltı'nın tamamını kapsadığını yayından sonra haritada kontrol edin.

## v0.2
- Başlangıç OSM'deki Saat Kulesi yakınında, çarpışma kontrollü noktada.
- Bina iç boşlukları (avlular) korunur. Han için OSM'de avlu yoksa yaklaşık avlu/giriş eklenir ve açılış ekranında yazar.
- Bina içinde yalnızca yaya yolu/geçit koridorunda yürünebilir.
- Harita raporu Render derleme günlüğünde "HARİTA RAPORU" başlığıyla ve açılış ekranında görünür.

## v0.3
- Oyun alanı derlemede Fevzipaşa, Eşrefpaşa/İkiçeşmelik ve Anafartalar geometrisine göre genişletilir; çevre şeridi de indirilir.
- Rapor: derleme günlüğü ve public/data/report.json.
- Bilinen eksik: deniz/kıyı çizilmiyor, zemin düz.

## v0.4
- Kemeraltı alanı relation dış parçaları birleştirilerek aranır.
- Rapora Anafartalar, sınırda kesilen yollar ve Saat Kulesi’nden erişilebilirlik eklendi.
- Haritadaki tüm yollar yürünebilir; sınırı geçen yollara bariyer konur.

## v0.5
- Arayüz: duraklatma, ayarlar, pusula, mini harita (M), keşif kaydı, koşu, ayak sesi.
- Görsel: dükkân katı, tente, balkon, korniş, kiremit ve parke dokusu, gökyüzü.
- Overpass yanıt vermezse önbellek / yayındaki harita kullanılır. İsterseniz public/data/map.json dosyasını data/map-cache.json olarak depoya ekleyin.

## v0.6
- OSM'den yaya geçidi, bank, park ve çim alanları.
- Parklardaki ek ağaçlar ve bazı sokak lambaları süslemedir, OSM verisi değildir.
- Eski önbellek haritasında yeni geçit/bank/park verisi bulunmaz.

## v0.7
- Saat Kulesi referans koordinatla doğrulanır; yoksa harita yayınlanmaz.
- Kıyı/deniz, iskele, trafik ışığı, durak, çöp kutusu, baba, pano, levha ve dükkân adları OSM'den.
- Uydurma ağaç, lamba, han avlusu ve han girişi kaldırıldı.
