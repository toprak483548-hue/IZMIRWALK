# IZMIRWALK

İzmir Konak çevresinde tarayıcıda çalışan 3B birinci şahıs yürüyüş deneyimi.

## Yerelde çalıştırma

```bash
npm install
npm run build
npm start
```

Ardından `http://localhost:3000` adresini açın. Harita verisi derleme sırasında OpenStreetMap Overpass servislerinden alınır.

## Render

Depodaki `render.yaml` dosyası Node web servisini tanımlar. Render dağıtımında derleme komutu `npm install && npm run build`, başlatma komutu `npm start` olarak ayarlanır.

## Kontroller

- Bilgisayar: WASD ile hareket, fareyle bakış.
- Telefon: Sol alttaki joystick ile hareket; ekranın sağ bölümünde sürükleyerek bakış.
- Tam ekran düğmesi oyunu tam ekrana geçirir.

Harita verisi © OpenStreetMap katkıcıları.
