# Steam Currency Converter

TR | [English](#english)

Steam Currency Converter, Steam ve SteamDB üzerindeki fiyatları manuel kur ile dönüştüren bir Manifest V3 Chrome uzantısıdır.

Bu proje, Steam ve SteamDB fiyat dönüşümünü tek bir uzantıda birleştirir. Türkçe ve İngilizce arayüz desteği sunar ve dönüşüm kurunu hem popup üzerinden hem de ayarlar sayfasından yönetmenizi sağlar.

## Türkçe

### Ne işe yarar?


### Dönüşüm kapsamı

Uzantı, sayfada görünen fiyat metninden kaynak para birimini algılar ve bunu seçtiğiniz hedef para birimine dönüştürür.

Bu şu anlama gelir:


### Desteklenen alanlar

#### Steam


#### SteamDB


### Chrome uzantısı olarak nasıl yüklenir?

Bu projeyi Chrome'a uzantı olarak yüklemek için:

1. Projeyi ZIP olarak indirin veya `git clone` ile bilgisayarınıza alın.
2. ZIP indirdiyseniz klasöre çıkarın.
3. Chrome'da `chrome://extensions` adresini açın.
4. Sağ üstten `Developer mode` seçeneğini açın.
5. `Load unpacked` düğmesine tıklayın.
6. Bu proje klasörünü seçin.

Projeyi doğrudan depo kök klasöründen yükleyebilirsiniz; çünkü kökte geçerli bir `manifest.json` dosyası zaten bulunuyor.

### Önerilen yükleme seçenekleri

#### Seçenek 1: Projeyi doğrudan klasörden yüklemek

Yerel kullanım veya hızlı test için en pratik yöntem budur.

1. `chrome://extensions` açın
2. `Developer mode` açın
3. `Load unpacked` tıklayın
4. Proje ana klasörünü seçin

#### Seçenek 2: Build alıp `dist/` klasörünü yüklemek

Daha derli toplu, paketlenmiş bir çıktı ile yüklemek isterseniz bunu kullanın.

1. Bağımlılıkları kurun:

```bash
npm install
```

2. Build alın:

```bash
npm run build
```

3. `chrome://extensions` açın
4. `Developer mode` açın
5. `Load unpacked` tıklayın
6. `dist` klasörünü seçin

### Chrome Web Store'a nasıl yayınlanır?

Yerel olarak `Load unpacked` ile yüklemek, Chrome Web Store'a yayınlamak ile aynı şey değildir.

Chrome Web Store'a yayınlamak için genel akış şu şekildedir:

1. Chrome Web Store Developer hesabı oluşturun.
2. Projeyi paketlenmiş şekilde hazırlayın:

```bash
npm install
npm run build
```

3. `dist` klasörünün içeriğini ZIP haline getirin.
4. Chrome Developer Dashboard'u açın: `https://chrome.google.com/webstore/devconsole`
5. `Add new item` ile ZIP dosyanızı yükleyin.
6. Mağaza açıklaması, ikonlar, ekran görüntüleri, kategori ve gizlilik alanlarını doldurun.
7. Gerekirse test talimatlarını ekleyin.
8. `Submit for review` ile incelemeye gönderin.

Bu proje için pratik notlar:


### Chrome Web Store hazırlık checklist'i

Yayın öncesi elinizde şunlar hazır olmalı:


Hazır görseller:


### Nasıl kullanılır?

1. Steam veya SteamDB açın.
2. Uzantı ikonuna tıklayın.
3. Hedef para birimini seçin veya özel hedef tanımlayın.
4. Manuel kur değerini girin.
5. Ayarları kaydedin.
6. Açık sekmeler kayıtlı kur ile otomatik güncellenir.

Daha fazla ayar gerekiyorsa popup içinden ayarlar sayfasını açabilirsiniz.

### Ayarlar


### Geliştirme

Bağımlılıkları kurun:

```bash
npm install
```

Testleri çalıştırın:

```bash
npm test
```

Production build alın:

```bash
npm run build
```

Development build alın:

```bash
npm run build:dev
```

### Proje yapısı

```text
.
|-- background.js
|-- manifest.json
|-- popup.html
|-- popup.js
|-- options.html
|-- options.js
|-- content/
|   |-- steam-content.js
|   `-- steamdb-content.js
|-- shared/
|   |-- constants.js
|   |-- currency.js
|   |-- dom-observer.js
|   |-- format.js
|   |-- i18n.js
|   |-- settings-page.js
|   |-- settings.js
|   `-- site.js
|-- styles/
|   |-- content.css
|   `-- ui.css
|-- tests/
|   |-- format.test.js
|   `-- ui.test.js
`-- webpack.config.js
```

### Notlar


## English

Steam Currency Converter is a Manifest V3 Chrome extension that converts prices on Steam and SteamDB with a manual exchange rate.

The project combines Steam and SteamDB price conversion into a single extension, includes Turkish and English UI support, and lets users manage the conversion rate from both the popup and the settings page.

### What it does


### Current conversion scope

The extension detects the source currency from the visible price text and converts it to the target you select.

It keeps a single saved multiplier for the selected target currency. Unsupported, malformed, or unrecognized price text is skipped instead of being force-converted.

That means:


### Supported pages

#### Steam


#### SteamDB


### How to install it in Chrome

If you want to use the extension locally in Chrome, follow these steps:

1. Download this repository as ZIP or clone it locally.
2. Extract the project if you downloaded ZIP.
# Steam Currency Converter

TR | [English](#english)

Steam Currency Converter is a Manifest V3 Chrome extension that converts prices on Steam and SteamDB using a manual exchange rate.

It detects the source currency from the visible price text, converts it to the target currency selected by the user, and keeps open tabs in sync when settings change.

## Türkçe

### Genel bakış

Steam Currency Converter, Steam ve SteamDB sayfalarında görünen fiyatları otomatik algılayıp seçtiğiniz hedef para birimine dönüştüren bir Chrome uzantısıdır.

Özellikler:

- Steam mağazasındaki desteklenen fiyat alanlarını dönüştürür
- SteamDB satış tablosundaki fiyatları dönüştürür
- Kaynak para birimini otomatik algılar
- `TRY`, `EUR`, `USD`, `GBP`, `KR` ve `CUSTOM` hedeflerini destekler
- Türkçe ve İngilizce arayüz sunar
- Ayarları `chrome.storage.sync` ile saklar

### Desteklenen alanlar

#### Steam

- Ürün sayfaları
- DLC fiyat satırları
- Bundle fiyat alanları
- Mağaza fiyat blokları
- Açılır fiyat metinleri
- Arama önerisi fiyatları

#### SteamDB

- Satış tablosu fiyat hücreleri
- Filtreleme ve sıralama sonrası yeniden çizilen tablo alanları

### Nasıl kullanılır?

1. Steam veya SteamDB açın.
2. Uzantı ikonuna tıklayın.
3. Hedef para birimini seçin veya özel hedef tanımlayın.
4. Manuel kur değerini girin.
5. Ayarları kaydedin.
6. Açık sekmeler otomatik olarak güncellenir.

### Chrome'a yerel kurulum

Yerel olarak yüklemek için:

1. `chrome://extensions` açın.
2. `Developer mode` açın.
3. `Load unpacked` tıklayın.
4. Proje klasörünü seçin.

İsterseniz doğrudan repo kökünü yükleyebilirsiniz. Paketlenmiş çıktı ile yüklemek için:

```bash
npm install
npm run build
```

Sonra `dist/` klasörünü `Load unpacked` ile seçin.

### Chrome Web Store yayını

Chrome Web Store'a göndermek için:

1. `npm install`
2. `npm run build`
3. `dist/` klasörünün içeriğini ZIP haline getirin
4. Chrome Developer Dashboard'a girin
5. ZIP paketini yükleyin
6. Store listing, privacy ve görsel alanlarını doldurun
7. İncelemeye gönderin

Notlar:

- Store'a repo kökünü veya `node_modules` klasörünü yüklemeyin
- Doğru paket, `dist/` içeriğinin ZIP'lenmiş halidir
- ZIP kökünde `manifest.json` bulunmalıdır

### Mağaza başvurusu için hazır dosyalar

- Gizlilik politikası: [PRIVACY.md](PRIVACY.md)
- Chrome Web Store form cevapları: [CWS_SUBMISSION.md](CWS_SUBMISSION.md)

### Hazır görseller

İkonlar:

- `icon16.png`
- `icon32.png`
- `icon48.png`
- `icon128.png`

Store ekran görüntüleri:

- `SteamCurrencyGeneratorMainPage1.png`
- `SteamCurrencyGeneratorMainPage2.png`
- `SteamCurrencyGeneratorGame.png`
- `SteamCurrencyGeneratorSearch.png`
- `SteamCurrencyGeneratorSteamDB.png`

Logo kaynağı:

- `SteamCurrencyGenerator.png`

### Geliştirme

Bağımlılıkları kurun:

```bash
npm install
```

Testleri çalıştırın:

```bash
npm test
```

Production build alın:

```bash
npm run build
```

Development build alın:

```bash
npm run build:dev
```

### Teknik notlar

- Uzantı yalnızca `storage` izni kullanır
- Sadece `store.steampowered.com` ve `steamdb.info` üzerinde çalışır
- Ayar değişiklikleri açık sekmelere otomatik yansır
- Paketlenmiş çıktı `dist/` klasörüne yazılır

## English

### Overview

Steam Currency Converter is a Chrome extension that detects prices on Steam and SteamDB and converts them into the target currency selected by the user.

It uses a single saved multiplier for the selected target currency and skips unsupported or unrecognized price text.

Key features:

- Converts supported price surfaces on the Steam store
- Converts price cells in SteamDB sales tables
- Detects the source currency automatically
- Supports `TRY`, `EUR`, `USD`, `GBP`, `KR`, and `CUSTOM` targets
- Includes Turkish and English UI
- Stores settings in `chrome.storage.sync`

### Supported surfaces

#### Steam

- Product pages
- DLC price rows
- Bundle price sections
- Store price blocks
- Dropdown price text
- Search suggestion prices

#### SteamDB

- Sales table price cells
- Dynamic table redraws after filtering or sorting

### How to use

1. Open Steam or SteamDB.
2. Click the extension icon.
3. Choose a target currency or define a custom target.
4. Enter a manual exchange rate.
5. Save the settings.
6. Open tabs refresh automatically.

### Local Chrome installation

To load the extension locally:

1. Open `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select the project folder

You can load the repository root directly. To use the bundled output instead, run:

```bash
npm install
npm run build
```

Then load the `dist/` folder with `Load unpacked`.

### Chrome Web Store publishing

To publish this project:

1. `npm install`
2. `npm run build`
3. Zip the contents of `dist/`
4. Open the Chrome Developer Dashboard
5. Upload the ZIP package
6. Fill in store listing, privacy, and asset fields
7. Submit for review

Notes:

- Do not upload the repository root or `node_modules`
- The correct package is a ZIP created from the contents of `dist/`
- The ZIP root must contain `manifest.json`

### Ready-to-use store resources

- Privacy policy: [PRIVACY.md](PRIVACY.md)
- Chrome Web Store form answers: [CWS_SUBMISSION.md](CWS_SUBMISSION.md)

### Prepared assets

Icons:

- `icon16.png`
- `icon32.png`
- `icon48.png`
- `icon128.png`

Store screenshots:

- `SteamCurrencyGeneratorMainPage1.png`
- `SteamCurrencyGeneratorMainPage2.png`
- `SteamCurrencyGeneratorGame.png`
- `SteamCurrencyGeneratorSearch.png`
- `SteamCurrencyGeneratorSteamDB.png`

Source logo:

- `SteamCurrencyGenerator.png`

### Development

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

Create a development build:

```bash
npm run build:dev
```

### Technical notes

- The extension only uses the `storage` permission
- It runs only on `store.steampowered.com` and `steamdb.info`
- Settings changes update open tabs automatically
- Bundled output is written to `dist/`

