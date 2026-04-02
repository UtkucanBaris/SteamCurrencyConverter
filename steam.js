(function() {
    'use strict';

    let exchangeRate = localStorage.getItem('steam_usd_try_rate');

    if (!exchangeRate) {
        exchangeRate = prompt("Steam fiyatlarını dönüştürmek için güncel USD/TRY kurunu girin (Örn: 32.50):");
        if (exchangeRate) {
            exchangeRate = parseFloat(exchangeRate.replace(',', '.'));
            localStorage.setItem('steam_usd_try_rate', exchangeRate);
        }
    } else {
        exchangeRate = parseFloat(exchangeRate);
    }

    if (isNaN(exchangeRate) || exchangeRate <= 0) {
        console.error("Geçersiz kur girildi. Steam fiyat dönüştürme işlemi durduruldu.");
        return;
    }

    // Fiyat metinlerinin barındığı spesifik sınıf ve seçiciler
    const targetSelectors = [
        '.discount_final_price',                             // İndirimli veya normal ana fiyat
        '.discount_original_price',                          // Üstü çizili eski fiyat
        '.game_area_dlc_price',                              // DLC listesindeki fiyatlar
        '.game_purchase_price',                              // Toplu paket satın alma fiyatı
        '.game_area_purchase_game_dropdown_menu_item_text',  // Abonelik seçenekleri (örn: EA Play)
        '[id$="_selected_text"]',                            // Abonelik dropdown menüsünde seçili metin
        '.steamdb_prices_top b',                             // SteamDB eklentisi tarafından eklenen fiyat
        '.bundle_final_price_with_discount',                 // Paket son fiyatı
        '.bundle_final_package_price',                       // Paket orijinal fiyatı
        '.match_price'                                       // Üst arama çubuğu anlık tamamlama fiyatı
    ].join(', ');

    function convertPrices() {
        const elements = document.querySelectorAll(targetSelectors);
        
        elements.forEach(el => {
            const originalHTML = el.innerHTML;
            
            // Scriptin aynı elementi defalarca dönüştürüp döngüye girmesini engellemek için
            // eğer string içinde TL simgesi (₺) varsa bu elementi atla.
            if (originalHTML.includes('₺')) return;

            // Regex: $ işaretini, fiyat rakamını ve yanındaki olası "USD" metnini yakalar
            // Örnek eşleşmeler: "$10.49", "$10.49 USD", "$ 20.99"
            const priceRegex = /\$\s*([0-9,.]+)(?:\s*USD)?/g;
            
            if (priceRegex.test(originalHTML)) {
                el.innerHTML = originalHTML.replace(priceRegex, (match, priceStr) => {
                    const usdPrice = parseFloat(priceStr.replace(',', '.'));
                    if (isNaN(usdPrice)) return match;
                    
                    const tryPrice = (usdPrice * exchangeRate).toFixed(2);
                    
                    // TL fiyatını yeşil ve belirgin, orijinal dolar fiyatını yanında gri ve küçük olarak göster
                    return `<span style="color:#a4d007; font-weight:bold;">₺${tryPrice}</span> <span style="font-size:0.85em; color:#888;">(${match})</span>`;
                });
            }
        });
    }

    function createFloatingButton() {
        if (document.getElementById('steam-rate-btn')) return;

        const btn = document.createElement('div');
        btn.id = 'steam-rate-btn';
        btn.innerHTML = `Kur: <b>${exchangeRate}</b> <span style="font-size:10px;">(Değiştir)</span>`;
        btn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #1b2838;
            color: #66c0f4;
            border: 1px solid #66c0f4;
            padding: 8px 12px;
            border-radius: 5px;
            cursor: pointer;
            z-index: 999999;
            font-family: Arial, sans-serif;
            font-size: 13px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.5);
            transition: background-color 0.2s;
        `;

        btn.addEventListener('mouseenter', () => btn.style.backgroundColor = '#2a475e');
        btn.addEventListener('mouseleave', () => btn.style.backgroundColor = '#1b2838');

        btn.addEventListener('click', () => {
            let newRate = prompt("Yeni USD/TRY kurunu girin:", exchangeRate);
            if (newRate) {
                newRate = parseFloat(newRate.replace(',', '.'));
                if (!isNaN(newRate) && newRate > 0) {
                    exchangeRate = newRate;
                    localStorage.setItem('steam_usd_try_rate', exchangeRate);
                    btn.innerHTML = `Kur: <b>${exchangeRate}</b> <span style="font-size:10px;">(Değiştir)</span>`;
                    
                    // DOM üzerine direkt text overwrite yapıldığı için en sağlıklı yöntem reload atmaktır
                    if (confirm("Kur güncellendi. Yeni fiyatların hesaplanabilmesi için sayfa yenilensin mi?")) {
                        location.reload();
                    }
                }
            }
        });

        document.body.appendChild(btn);
    }

    // İlk tarama ve arayüz butonunun oluşturulması
    convertPrices();
    createFloatingButton();

    // Dinamik DOM değişikliklerini izle
    const observer = new MutationObserver((mutationsList) => {
        let shouldConvert = false;
        
        for (let mutation of mutationsList) {
            // childList: Sayfa değiştirme, sekmeler arası geçiş veya aşağı kaydırma
            // characterData: Abonelik listelerinde açılır menü metninin değişmesi
            if ((mutation.type === 'childList' && mutation.addedNodes.length > 0) || mutation.type === 'characterData') {
                shouldConvert = true;
                break;
            }
        }

        if (shouldConvert) {
            convertPrices();
        }
    });

    // Body üzerindeki tüm alt element ve text değişikliklerini takip et
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

})();