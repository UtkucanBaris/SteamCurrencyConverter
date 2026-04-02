(function() {
    'use strict';

    // LocalStorage üzerinden kaydedilen kuru çek
    let exchangeRate = localStorage.getItem('steamdb_usd_try_rate');

    if (!exchangeRate) {
        exchangeRate = prompt("SteamDB fiyatlarını dönüştürmek için güncel USD/TRY kurunu girin (Örn: 32.50):");
        if (exchangeRate) {
            exchangeRate = parseFloat(exchangeRate.replace(',', '.'));
            localStorage.setItem('steamdb_usd_try_rate', exchangeRate);
        }
    } else {
        exchangeRate = parseFloat(exchangeRate);
    }

    if (isNaN(exchangeRate) || exchangeRate <= 0) {
        console.error("Geçersiz kur girildi. Dönüştürme işlemi durduruldu.");
        return;
    }

    function convertPrices() {
        // Tablodaki 5. sütun fiyat sütunudur ve sadece henüz dönüştürülmemiş olanları seçiyoruz.
        const priceCells = document.querySelectorAll('table.table-sales tbody tr td:nth-child(5):not([data-converted="true"])');

        priceCells.forEach(cell => {
            const sortData = cell.getAttribute('data-sort');
            if (!sortData) return;

            // data-sort değeri fiyatı cent cinsinden tutar (örn: 999 = $9.99)
            const usdCents = parseInt(sortData, 10);
            if (isNaN(usdCents)) return;

            const usdPrice = usdCents / 100;

            // Ücretsiz oyunları veya verisi olmayanları atla
            if (usdPrice === 0) {
                cell.dataset.converted = "true";
                return; 
            }

            const tryPrice = (usdPrice * exchangeRate).toFixed(2);

            // Yeni HTML yapısı: Üstte yeşil TL fiyatı, altta ufak gri Dolar fiyatı
            cell.innerHTML = `
                <div style="font-weight: bold; color: #00ca00;">₺${tryPrice}</div>
                <div style="font-size: 11px; color: #a0a0a0;">$${usdPrice.toFixed(2)}</div>
            `;
            
            // Hücreyi işaretle (MutationObserver tetiklendiğinde aynı hücreyi tekrar hesaplamamak için)
            cell.dataset.converted = "true";
        });
    }

    function addUpdateRateButton() {
        if (document.getElementById('update-rate-btn')) return;

        // Fiyat sütununun başlığını bul
        const headerCell = document.querySelector('th[data-name="price"] .dt-column-header');
        if (!headerCell) return;

        const btn = document.createElement('button');
        btn.id = 'update-rate-btn';
        btn.textContent = `Kur: ${exchangeRate}`;
        btn.style.cssText = 'margin-left: 8px; font-size: 11px; padding: 2px 6px; cursor: pointer; background: #1b2838; color: #66c0f4; border: 1px solid #66c0f4; border-radius: 3px;';

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation(); // Tablonun sıralanmasını engelle
            
            let newRate = prompt("Yeni USD/TRY kurunu girin:", exchangeRate);
            if (newRate) {
                newRate = parseFloat(newRate.replace(',', '.'));
                if (!isNaN(newRate) && newRate > 0) {
                    exchangeRate = newRate;
                    localStorage.setItem('steamdb_usd_try_rate', exchangeRate);
                    btn.textContent = `Kur: ${exchangeRate}`;

                    // Kuru değiştirdiğimiz için mevcut hücrelerin işaretini kaldır ve yeniden dönüştür
                    document.querySelectorAll('td[data-converted="true"]').forEach(c => c.removeAttribute('data-converted'));
                    convertPrices();
                }
            }
        });

        headerCell.appendChild(btn);
    }

    // İlk çalıştırma
    convertPrices();
    addUpdateRateButton();

    // DOM değişikliklerini izlemek için MutationObserver kurulumu
    const targetNode = document.querySelector('table.table-sales tbody') || document.body;
    const config = { childList: true, subtree: true };

    const observer = new MutationObserver((mutationsList) => {
        let DOMChanged = false;
        
        for (const mutation of mutationsList) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                DOMChanged = true;
                break;
            }
        }

        if (DOMChanged) {
            convertPrices();
            addUpdateRateButton(); // Tablo yeniden oluşturulursa butonu tekrar eklemek için
        }
    });

    observer.observe(targetNode, config);

})();