const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const captureButton = document.getElementById("capture");
const gallery = document.getElementById("gallery");
const stripContainer = document.getElementById("strip-container");
const filterToggle = document.getElementById("filter-toggle");

let photoCount = 0;
let sessionActive = false;
let countdown = 0;
let countdownInterval;
let capturedPhotos = [];
let selectedPhotos = [];
let selectedTemplate = 'classic';
let customTemplateImage = null;
let isBlackWhite = false;
const MAX_PHOTOS = 10;
const STRIP_PHOTOS = 4;

navigator.mediaDevices.getUserMedia({video: true})
    .then((stream) => {
        video.srcObject = stream;
    })
    .catch((error) => {
        console.error("Error accessing webcam:", error);
    });

filterToggle.addEventListener('click', function() {
    isBlackWhite = !isBlackWhite;
    
    if (isBlackWhite) {
        video.classList.add('bw-filter');
        filterToggle.classList.add('active');
        filterToggle.innerHTML = '🎨 Color';
        filterToggle.title = 'Switch to color mode';
    } else {
        video.classList.remove('bw-filter');
        filterToggle.classList.remove('active');
        filterToggle.innerHTML = '🎨 Black & White';
        filterToggle.title = 'Switch to black & white mode';
    }
});

document.querySelectorAll('.template-option').forEach(option => {
    option.addEventListener('click', function() {
        document.querySelectorAll('.template-option').forEach(opt => opt.classList.remove('selected'));
        
        this.classList.add('selected');
        
        const previousTemplate = selectedTemplate;
        selectedTemplate = this.dataset.template;
        
        if (selectedTemplate === 'custom') {
            document.getElementById('template-upload').click();
        }
        
        if (capturedPhotos.length > 0) {
            updateStripPreview();
        }
    });
});

document.getElementById('template-upload').addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            customTemplateImage = e.target.result;
            
            const customPreview = document.querySelector('.custom-preview');
            customPreview.style.backgroundImage = `url(${customTemplateImage})`;
            customPreview.style.backgroundSize = 'cover';
            customPreview.style.backgroundPosition = 'center';
            customPreview.innerHTML = '';
            
            if (capturedPhotos.length > 0) {
                updateStripPreview();
            }
            
            showTemplateUploadNotification();
        };
        reader.readAsDataURL(file);
    }
});

document.querySelector('.template-option[data-template="classic"]').classList.add('selected');

document.addEventListener('DOMContentLoaded', function() {
    const sampleImages = document.querySelectorAll('.sample-image');
    sampleImages.forEach(image => {
        image.addEventListener('click', function() {
            showImageModal(this.src, this.alt);
        });
    });
});

function showImageModal(imageSrc, imageAlt) {
    const modal = document.createElement('div');
    modal.classList.add('image-modal');
    modal.innerHTML = `
        <div class="modal-content">
            <span class="modal-close">&times;</span>
            <img src="${imageSrc}" alt="${imageAlt}" class="modal-image">
            <div class="modal-caption">${imageAlt}</div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        backdrop-filter: blur(5px);
    `;
    
    const modalContent = modal.querySelector('.modal-content');
    modalContent.style.cssText = `
        position: relative;
        background: white;
        padding: 20px;
        border-radius: 15px;
        max-width: 100%;
        max-height: 90%;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    `;
    
    const modalImage = modal.querySelector('.modal-image');
    modalImage.style.cssText = `
        max-width: 100%;
        height: auto;
        border-radius: 10px;
        margin-bottom: 10px;
    `;
    
    const modalClose = modal.querySelector('.modal-close');
    modalClose.style.cssText = `
        position: absolute;
        top: 10px;
        right: 15px;
        font-size: 24px;
        cursor: pointer;
        color: #999;
        font-weight: bold;
    `;
    
    const modalCaption = modal.querySelector('.modal-caption');
    modalCaption.style.cssText = `
        font-family: var(--font-family);
        color: #333;
        font-size: 16px;
        font-weight: bold;
    `;
    
    function closeModal() {
        document.body.removeChild(modal);
    }
    
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
}

function updateStripPreview() {
    stripContainer.innerHTML = '';
    
    if (capturedPhotos.length > 0) {
        createPhotboothStrip();
    }
}

captureButton.addEventListener("click", () => {
    if (!sessionActive) {
        startPhotoSession();
    }
});

function startPhotoSession() {
    sessionActive = true;
    photoCount = 0;
    capturedPhotos = [];
    selectedPhotos = [];
    
    stripContainer.innerHTML = "";
    
    const photoSelectionSection = document.getElementById('photo-selection-section');
    if (photoSelectionSection) {
        photoSelectionSection.style.display = 'none';
    }
    
    resetTemplateSelection();
    
    captureButton.innerText = "Session in Progress...";
    captureButton.disabled = true;
    
    showSessionNotification();
    
    startCountdown();
}

function resetTemplateSelection() {
    const templateSelection = document.querySelector('.template-selection');
    templateSelection.classList.remove('template-active');
    
    const instructionText = templateSelection.querySelector('.template-instruction');
    if (instructionText) {
        instructionText.remove();
    }
    
    document.querySelectorAll('.template-option').forEach(option => {
        option.classList.remove('template-clickable');
    });
}

function startCountdown() {
    countdown = 10;
    updateCountdownDisplay();
    
    countdownInterval = setInterval(() => {
        countdown--;
        updateCountdownDisplay();
        
        if (countdown === 0) {
            clearInterval(countdownInterval);
            takePhoto();
        }
    }, 1000);
}

function updateCountdownDisplay() {
    let countdownDisplay = document.getElementById('countdown-display');
    
    if (countdown > 0) {
        if (!countdownDisplay) {
            countdownDisplay = document.createElement('div');
            countdownDisplay.id = 'countdown-display';
            document.querySelector('.container').appendChild(countdownDisplay);
        }
        
        if (countdown > 3) {
            captureButton.innerText = `Get Ready! Photo ${photoCount + 1}/${MAX_PHOTOS}`;
            countdownDisplay.innerHTML = `
                <div class="countdown-info">
                    <div class="countdown-number">${countdown}</div>
                    <div class="countdown-text">Get ready for photo ${photoCount + 1}/${MAX_PHOTOS}</div>
                </div>
            `;
            countdownDisplay.className = 'countdown-display prepare';
        } else {
            captureButton.innerText = `SMILE! ${countdown}...`;
            countdownDisplay.innerHTML = `
                <div class="countdown-info">
                    <div class="countdown-number final">${countdown}</div>
                    <div class="countdown-text">SMILE! 📸</div>
                </div>
            `;
            countdownDisplay.className = 'countdown-display final';
        }
    } else {
        captureButton.innerText = "Capturing...";
        if (countdownDisplay) {
            countdownDisplay.innerHTML = `
                <div class="countdown-info">
                    <div class="countdown-captured">📸 CAPTURED!</div>
                </div>
            `;
            countdownDisplay.className = 'countdown-display captured';
            
            setTimeout(() => {
                if (countdownDisplay) {
                    countdownDisplay.remove();
                }
            }, 1000);
        }
    }
}

function takePhoto() {
    const context = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    if (isBlackWhite) {
        applyBlackWhiteFilter(context, canvas.width, canvas.height);
    }

    const imageUrl = canvas.toDataURL("image/png");
    
    capturedPhotos.push(imageUrl);
    photoCount++;
    
    triggerCameraAnimation(photoCount);
    
    captureButton.innerText = `Photo ${photoCount}/${MAX_PHOTOS} captured!`;
    
    if (photoCount < MAX_PHOTOS) {
        setTimeout(() => {
            startCountdown();
        }, 2000);
    } else {
        setTimeout(() => {
            showPhotoSelection();
        }, 1000);
    }
}

function applyBlackWhiteFilter(context, width, height) {
    const imageData = context.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
        const red = data[i];
        const green = data[i + 1];
        const blue = data[i + 2];
        
        const gray = Math.round(0.299 * red + 0.587 * green + 0.114 * blue);
        
        const enhanced = Math.min(255, Math.max(0, gray * 1.2 + 10));
        
        data[i] = enhanced;
        data[i + 1] = enhanced;
        data[i + 2] = enhanced;
    }
    
    context.putImageData(imageData, 0, 0);
}

function showPhotoSelection() {
    captureButton.innerText = "Choose your photos...";
    
    let photoSelectionSection = document.getElementById('photo-selection-section');
    if (!photoSelectionSection) {
        photoSelectionSection = document.createElement('div');
        photoSelectionSection.id = 'photo-selection-section';
        photoSelectionSection.className = 'photo-selection-section';
        document.querySelector('.container').appendChild(photoSelectionSection);
    }
    
    photoSelectionSection.innerHTML = `
        <div class="photo-selection-container">
            <h3>Select ${STRIP_PHOTOS} photos for your strip</h3>
            <p>Click on photos to select/deselect them</p>
            <div class="photo-grid">
                ${capturedPhotos.map((photo, index) => `
                    <div class="photo-selector" data-index="${index}">
                        <img src="${photo}" alt="Photo ${index + 1}">
                        <div class="photo-overlay">
                            <span class="photo-number">${index + 1}</span>
                            <div class="selection-indicator">✓</div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="selection-actions">
                <button class="action-btn secondary" onclick="resetPhotoSelection()">Reset Selection</button>
                <button class="action-btn primary" onclick="proceedWithSelection()" id="proceed-btn" disabled>
                    Create Strip (0/${STRIP_PHOTOS} selected)
                </button>
            </div>
        </div>
    `;
    
    photoSelectionSection.style.display = 'block';
    
    document.querySelectorAll('.photo-selector').forEach(selector => {
        selector.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            togglePhotoSelection(index);
        });
    });
    
    showNotification('Select exactly 4 photos to create your strip!', 'info');
}

function togglePhotoSelection(index) {
    const selector = document.querySelector(`[data-index="${index}"]`);
    const isSelected = selectedPhotos.includes(index);
    
    if (isSelected) {
        selectedPhotos = selectedPhotos.filter(i => i !== index);
        selector.classList.remove('selected');
    } else {
        if (selectedPhotos.length < STRIP_PHOTOS) {
            selectedPhotos.push(index);
            selector.classList.add('selected');
        } else {
            showNotification(`You can only select ${STRIP_PHOTOS} photos!`, 'warning');
            return;
        }
    }
    
    updateProceedButton();
}

function updateProceedButton() {
    const proceedBtn = document.getElementById('proceed-btn');
    const count = selectedPhotos.length;
    
    proceedBtn.textContent = `Create Strip (${count}/${STRIP_PHOTOS} selected)`;
    proceedBtn.disabled = count !== STRIP_PHOTOS;
    
    if (count === STRIP_PHOTOS) {
        proceedBtn.classList.add('ready');
    } else {
        proceedBtn.classList.remove('ready');
    }
}

function resetPhotoSelection() {
    selectedPhotos = [];
    document.querySelectorAll('.photo-selector').forEach(selector => {
        selector.classList.remove('selected');
    });
    updateProceedButton();
}

function proceedWithSelection() {
    if (selectedPhotos.length !== STRIP_PHOTOS) {
        showNotification(`Please select exactly ${STRIP_PHOTOS} photos!`, 'warning');
        return;
    }
    
    document.getElementById('photo-selection-section').style.display = 'none';
    
    const selectedPhotoData = selectedPhotos.sort((a, b) => a - b).map(index => capturedPhotos[index]);
    
    capturedPhotos = selectedPhotoData;
    
    collectCaptions();
}

function collectCaptions() {
    captureButton.innerText = "Creating your photos...";
    
    createPhotboothStrip();
    
    for (let i = 0; i < capturedPhotos.length; i++) {
        const polaroid = document.createElement("div");
        polaroid.classList.add("polaroid");

        const img = document.createElement("img");
        img.src = capturedPhotos[i];

        polaroid.appendChild(img);
        gallery.appendChild(polaroid);
    }
    
    showTemplateSwitchingInstructions();
    
    sessionActive = false;
    captureButton.innerText = "Start New Session";
    captureButton.disabled = false;
    
    showSessionCompleteNotification();
}

function showTemplateSwitchingInstructions() {
    const templateSelection = document.querySelector('.template-selection');
    
    templateSelection.classList.add('template-active');
    
    let instructionText = templateSelection.querySelector('.template-instruction');
    if (!instructionText) {
        instructionText = document.createElement('div');
        instructionText.classList.add('template-instruction');
        instructionText.innerHTML = '✨ Click any template below to see your photos with different styles! ✨';
        templateSelection.insertBefore(instructionText, templateSelection.querySelector('h3').nextSibling);
    }
    
    document.querySelectorAll('.template-option').forEach(option => {
        option.classList.add('template-clickable');
    });
}

function createPhotboothStrip() {
    const strip = document.createElement("div");
    strip.classList.add("photobooth-strip");
    strip.classList.add(`template-${selectedTemplate}`);
    
    if (selectedTemplate === 'custom' && customTemplateImage) {
        createCustomTemplateStrip(strip);
        return;
    }
    
    if (selectedTemplate === 'custom' && customTemplateImage) {
        const customBg = document.createElement("div");
        customBg.classList.add("strip-custom-bg");
        customBg.style.backgroundImage = `url(${customTemplateImage})`;
        strip.appendChild(customBg);
    }
    
    const topBorder = document.createElement("div");
    topBorder.classList.add("strip-border-top", `border-${selectedTemplate}`);
    strip.appendChild(topBorder);
    
    const templateBg = document.createElement("div");
    templateBg.classList.add("strip-template-bg", `bg-${selectedTemplate}`);
    strip.appendChild(templateBg);
    
    const header = document.createElement("div");
    header.classList.add("strip-header", `header-${selectedTemplate}`);
    header.innerHTML = getTemplateHeader(selectedTemplate);
    strip.appendChild(header);
    
    const photosContainer = document.createElement("div");
    photosContainer.classList.add("strip-photos-container");
    
    capturedPhotos.forEach((imageUrl, index) => {
        const photoFrame = document.createElement("div");
        photoFrame.classList.add("strip-photo-frame", `frame-${selectedTemplate}`);
        
        const img = document.createElement("img");
        img.classList.add("strip-photo");
        img.src = imageUrl;
        img.alt = `Photo ${index + 1}`;
        
        const photoNumber = document.createElement("div");
        photoNumber.classList.add("strip-photo-number", `number-${selectedTemplate}`);
        photoNumber.innerText = index + 1;
        
        photoFrame.appendChild(img);
        photoFrame.appendChild(photoNumber);
        photosContainer.appendChild(photoFrame);
    });
    
    strip.appendChild(photosContainer);
    
    const footer = document.createElement("div");
    footer.classList.add("strip-footer", `footer-${selectedTemplate}`);
    const today = new Date();
    const time = today.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    footer.innerHTML = getTemplateFooter(selectedTemplate, today, time);
    strip.appendChild(footer);
    
    const bottomBorder = document.createElement("div");
    bottomBorder.classList.add("strip-border-bottom", `border-${selectedTemplate}`);
    strip.appendChild(bottomBorder);
    
    const actionButtons = document.createElement("div");
    actionButtons.classList.add("strip-actions");
    actionButtons.innerHTML = `
        <button class="action-btn print-btn" onclick="printStrip(this.parentElement.parentElement)">
            🖨️ Print
        </button>
        <button class="action-btn save-btn" onclick="saveStrip(this.parentElement.parentElement)">
            💾 Save
        </button>
    `;
    strip.appendChild(actionButtons);
    
    stripContainer.appendChild(strip);
}

function createCustomTemplateStrip(strip) {
    strip.style.backgroundImage = `url(${customTemplateImage})`;
    strip.style.backgroundSize = 'cover';
    strip.style.backgroundPosition = 'center';
    strip.style.backgroundRepeat = 'no-repeat';
    
    const photosContainer = document.createElement("div");
    photosContainer.classList.add("custom-photos-container");
    
    capturedPhotos.forEach((imageUrl, index) => {
        const photoSlot = document.createElement("div");
        photoSlot.classList.add("custom-photo-slot");
        
        const img = document.createElement("img");
        img.classList.add("custom-photo");
        img.src = imageUrl;
        img.alt = `Photo ${index + 1}`;
        
        photoSlot.appendChild(img);
        photosContainer.appendChild(photoSlot);
    });
    
    strip.appendChild(photosContainer);
    
    const actionButtons = document.createElement("div");
    actionButtons.classList.add("strip-actions", "custom-actions");
    actionButtons.innerHTML = `
        <button class="action-btn print-btn" onclick="printStrip(this.parentElement.parentElement)">
            🖨️ Print
        </button>
        <button class="action-btn save-btn" onclick="saveStrip(this.parentElement.parentElement)">
            💾 Save
        </button>
    `;
    strip.appendChild(actionButtons);
    
    stripContainer.appendChild(strip);
}

function getTemplateHeader(template) {
    switch(template) {
        case 'classic':
            return `
                <div class="strip-logo">📸</div>
                <div class="strip-title">GJ PHOTOBOOTH</div>
                <div class="strip-subtitle">MEMORIES CAPTURED</div>
            `;
        case 'vintage':
            return `
                <div class="strip-logo">🎞️</div>
                <div class="strip-title">VINTAGE MEMORIES</div>
                <div class="strip-subtitle">Est. 2025</div>
            `;
        case 'custom':
            return `
                <div class="strip-logo">🌟</div>
                <div class="strip-title">CUSTOM BOOTH</div>
                <div class="strip-subtitle">Your Style</div>
            `;
        default:
            return `
                <div class="strip-logo">📸</div>
                <div class="strip-title">GJ PHOTOBOOTH</div>
                <div class="strip-subtitle">MEMORIES CAPTURED</div>
            `;
    }
}

function getTemplateFooter(template, date, time) {
    const baseFooter = `
        <div class="strip-date">${date.toLocaleDateString()}</div>
        <div class="strip-time">${time}</div>
    `;
    
    switch(template) {
        case 'classic':
            return baseFooter + `<div class="strip-watermark">www.gjphotobooth.com</div>`;
        case 'vintage':
            return baseFooter + `<div class="strip-watermark">~ Classic Moments ~</div>`;
        case 'custom':
            return baseFooter + `<div class="strip-watermark">Custom Creation</div>`;
        default:
            return baseFooter + `<div class="strip-watermark">www.gjphotobooth.com</div>`;
    }
}

function printStrip(stripElement) {
    showPrintCopyDialog(stripElement);
}

function showPrintCopyDialog(stripElement) {
    const copyDialog = document.createElement('div');
    copyDialog.className = 'copy-dialog-overlay';
    copyDialog.innerHTML = `
        <div class="copy-dialog">
            <h3>Print Options</h3>
            <p>How many copies would you like to print?</p>
            <div class="copy-options">
                <button class="copy-btn" data-copies="1">1 Copy</button>
                <button class="copy-btn selected" data-copies="2">2 Copies</button>
                <button class="copy-btn" data-copies="3">3 Copies</button>
                <button class="copy-btn" data-copies="4">4 Copies</button>
            </div>
            <div class="copy-actions">
                <button class="action-btn secondary" onclick="closeCopyDialog()">Cancel</button>
                <button class="action-btn primary" onclick="proceedToPrint()">Print</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(copyDialog);
    
    copyDialog.stripElement = stripElement;
    copyDialog.selectedCopies = 2;
    
    copyDialog.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            copyDialog.querySelectorAll('.copy-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            copyDialog.selectedCopies = parseInt(this.dataset.copies);
        });
    });
    
    window.currentCopyDialog = copyDialog;
}

function closeCopyDialog() {
    const dialog = document.querySelector('.copy-dialog-overlay');
    if (dialog) {
        dialog.remove();
    }
    window.currentCopyDialog = null;
}

function proceedToPrint() {
    const dialog = window.currentCopyDialog;
    if (!dialog) return;
    
    const copies = dialog.selectedCopies;
    const stripElement = dialog.stripElement;
    
    closeCopyDialog();
    
    showPrintNotification();
    
    convertStripToCanvas(stripElement.cloneNode(true)).then(canvas => {
        const printWindow = window.open('', '_blank', 'width=800,height=1000');
        
        const imageDataUrl = canvas.toDataURL('image/png', 1.0);
        
        const copyElements = Array.from({length: copies}, (_, i) => `
            <div class="copy-container" style="page-break-after: ${i < copies - 1 ? 'always' : 'auto'};">
                <img src="${imageDataUrl}" alt="Photobooth Strip Copy ${i + 1}" class="strip-image" />
                <div class="print-info">
                    <p>GJ PhotoBooth Studio - ${new Date().toLocaleDateString()} - Copy ${i + 1}/${copies}</p>
                </div>
            </div>
        `).join('');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Photobooth Strip - ${copies} Copies</title>
                    <style>
                        @media print {
                            body {
                                margin: 0;
                                padding: 20px;
                                background: white;
                            }
                            .copy-container {
                                display: flex;
                                flex-direction: column;
                                justify-content: center;
                                align-items: center;
                                min-height: 100vh;
                                page-break-inside: avoid;
                            }
                            .strip-image {
                                max-width: 300px;
                                max-height: 900px;
                                width: auto;
                                height: auto;
                                image-rendering: -webkit-optimize-contrast;
                                image-rendering: crisp-edges;
                            }
                            .print-info {
                                margin-top: 20px;
                                text-align: center;
                                color: #666;
                                font-size: 12px;
                            }
                            @page {
                                size: A4 portrait;
                                margin: 1cm;
                            }
                        }
                        body {
                            margin: 0;
                            padding: 20px;
                            background: white;
                            font-family: Arial, sans-serif;
                        }
                        .copy-container {
                            display: flex;
                            flex-direction: column;
                            justify-content: center;
                            align-items: center;
                            min-height: 100vh;
                            text-align: center;
                        }
                        .strip-image {
                            max-width: 300px;
                            max-height: 900px;
                            width: auto;
                            height: auto;
                            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
                            border-radius: 8px;
                            margin-bottom: 20px;
                        }
                        .print-info {
                            color: #666;
                            font-size: 12px;
                            margin-bottom: 20px;
                        }
                        .no-print {
                            margin-top: 20px;
                        }
                        .print-btn {
                            background: #333;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 5px;
                            cursor: pointer;
                            margin-right: 10px;
                        }
                        .print-btn:hover {
                            background: #555;
                        }
                        @media print {
                            .no-print { display: none !important; }
                        }
                    </style>
                </head>
                <body>
                    ${copyElements}
                    <div class="no-print">
                        <div style="text-align: center; padding: 20px;">
                            <button class="print-btn" onclick="window.print()">🖨️ Print ${copies} Copies</button>
                            <button class="print-btn" onclick="window.close()">❌ Close</button>
                        </div>
                    </div>
                </body>
            </html>
        `);
        
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
        }, 500);
        
    }).catch(error => {
        console.error('Error creating print version:', error);
        showNotification(
            'Error preparing strip for printing. Please try saving as PNG instead.',
            'error',
            4000
        );
    });
}

function saveStrip(stripElement) {
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.left = '-9999px';
    tempContainer.style.top = '0';
    tempContainer.style.background = 'white';
    tempContainer.style.padding = '20px';
    
    const stripClone = stripElement.cloneNode(true);
    const actionButtons = stripClone.querySelector('.strip-actions');
    if (actionButtons) actionButtons.remove();
    
    tempContainer.appendChild(stripClone);
    document.body.appendChild(tempContainer);
    
    convertStripToCanvas(stripClone).then(canvas => {
        canvas.toBlob(function(blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `photobooth-strip-${new Date().getTime()}.png`;
            a.click();
            
            URL.revokeObjectURL(url);
            document.body.removeChild(tempContainer);
            
            showSaveSuccessNotification();
        }, 'image/png');
    }).catch(error => {
        console.error('Error saving strip:', error);
        document.body.removeChild(tempContainer);
        showSaveErrorNotification();
    });
}

async function convertStripToCanvas(stripElement) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = 300;
    canvas.height = 900;
    
    const isCustom = stripElement.classList.contains('template-custom');
    const templateClass = Array.from(stripElement.classList).find(cls => cls.startsWith('template-'));
    const template = templateClass ? templateClass.replace('template-', '') : 'classic';
    
    if (isCustom && customTemplateImage) {
        return await createCustomTemplateCanvas(canvas, ctx);
    }
    
    await drawTemplateBackground(ctx, template, canvas.width, canvas.height);
    
    drawTemplateBorders(ctx, template, canvas.width, canvas.height);
    
    drawTemplateHeader(ctx, template, canvas.width);
    
    const photos = stripElement.querySelectorAll('.strip-photo');
    await drawPhotosOnCanvas(ctx, photos, template, canvas.width);
    
    drawTemplateFooter(ctx, template, canvas.width, canvas.height);
    
    return canvas;
}

async function createCustomTemplateCanvas(canvas, ctx) {
    if (customTemplateImage) {
        await drawImageOnCanvas(ctx, customTemplateImage, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    const photoWidth = 260;
    const photoHeight = 160;
    const startY = 100;
    const spacing = 180;
    
    for (let i = 0; i < capturedPhotos.length; i++) {
        const y = startY + (i * spacing);
        
        ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.fillRect(20, y, photoWidth, photoHeight);
        
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.strokeRect(20, y, photoWidth, photoHeight);
        ctx.setLineDash([]);
        
        await drawImageOnCanvas(ctx, capturedPhotos[i], 25, y + 5, photoWidth - 10, photoHeight - 10);
    }
    
    return canvas;
}

async function drawTemplateBackground(ctx, template, width, height) {
    switch(template) {
        case 'classic':
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, width, height);
            break;
        case 'vintage':
            ctx.fillStyle = '#f4f1e8';
            ctx.fillRect(0, 0, width, height);
            for (let i = 0; i < 500; i++) {
                ctx.fillStyle = `rgba(139, 69, 19, ${Math.random() * 0.1})`;
                ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
            }
            break;
        default:
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, width, height);
    }
}

function drawTemplateBorders(ctx, template, width, height) {
    const borderHeight = 15;
    
    switch(template) {
        case 'classic':
            for (let i = 0; i < width; i += 20) {
                ctx.fillStyle = i % 40 === 0 ? '#333' : 'white';
                ctx.fillRect(i, 0, 20, borderHeight);
                ctx.fillRect(i, height - borderHeight, 20, borderHeight);
            }
            break;
        case 'vintage':
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(0, 0, width, borderHeight);
            ctx.fillRect(0, height - borderHeight, width, borderHeight);
            break;
    }
    
    ctx.fillStyle = '#333';
    ctx.fillRect(0, 0, 5, height);
    ctx.fillRect(width - 5, 0, 5, height);
}

//Draw template header
function drawTemplateHeader(ctx, template, width) {
    const headerY = 50;
    
    // Set text properties based on template
    let textColor = '#333';
    if (template === 'vintage') textColor = '#8B4513';
    
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    
    // Logo emoji
    ctx.font = 'bold 32px Arial';
    const logos = {
        classic: '📸',
        vintage: '🎞️'
    };
    ctx.fillText(logos[template] || '📸', width / 2, headerY);
    
    // Title
    ctx.font = 'bold 24px Arial';
    const titles = {
        classic: 'GJ PHOTOBOOTH',
        vintage: 'VINTAGE MEMORIES'
    };
    ctx.fillText(titles[template] || 'GJ PHOTOBOOTH', width / 2, headerY + 35);
    
    // Subtitle
    ctx.font = '16px Arial';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const subtitles = {
        classic: 'MEMORIES CAPTURED',
        vintage: 'Est. 2025'
    };
    ctx.fillText(subtitles[template] || 'MEMORIES CAPTURED', width / 2, headerY + 55);
    
    // Decorative line
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, headerY + 75);
    ctx.lineTo(width - 50, headerY + 75);
    ctx.stroke();
}

//Draw photos on canvas
async function drawPhotosOnCanvas(ctx, photos, template, width) {
    const photoWidth = 240;
    const photoHeight = 140;
    const startY = 150;
    const spacing = 160;
    
    for (let i = 0; i < photos.length; i++) {
        const y = startY + (i * spacing);
        
        // Draw photo frame
        ctx.fillStyle = '#ddd';
        ctx.fillRect(25, y, photoWidth + 10, photoHeight + 10);
        ctx.fillStyle = 'white';
        ctx.fillRect(30, y + 5, photoWidth, photoHeight);
        
        // Draw the photo
        await drawImageOnCanvas(ctx, photos[i].src, 30, y + 5, photoWidth, photoHeight);
        
        // Add photo number
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(width - 60, y + 10, 30, 30);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.fillText((i + 1).toString(), width - 45, y + 32);
        
        // Add subtle shadow
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(35, y + 10, photoWidth, photoHeight);
    }
}

//Draw template footer
function drawTemplateFooter(ctx, template, width, height) {
    const footerY = height - 100;
    
    // Set text properties
    let textColor = '#333';
    if (template === 'vintage') textColor = '#8B4513';
    
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    
    // Date and time
    const today = new Date();
    ctx.font = 'bold 18px Arial';
    ctx.fillText(today.toLocaleDateString(), width / 2, footerY);
    
    ctx.font = '14px Arial';
    ctx.fillText(today.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), width / 2, footerY + 25);
    
    // Watermark
    ctx.font = '12px Arial';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    const watermarks = {
        classic: 'www.gjphotobooth.com',
        vintage: '~ Classic Moments ~'
    };
    ctx.fillText(watermarks[template] || 'www.gjphotobooth.com', width / 2, footerY + 50);
}

//Helper function to draw image on canvas
function drawImageOnCanvas(ctx, imageSrc, x, y, width, height) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = function() {
            ctx.drawImage(img, x, y, width, height);
            resolve();
        };
        img.onerror = reject;
        img.src = imageSrc;
    });
}

// Modern Notification System
function showNotification(message, type = 'info', duration = 4000, actions = null) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => {
        notification.classList.add('hide');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 400);
    });

    // Create notification element
    const notification = document.createElement('div');
    notification.classList.add('notification', type);
    
    // Get icon based on type
    const icons = {
        success: '✅',
        info: 'ℹ️',
        warning: '⚠️',
        error: '❌'
    };
    
    // Create notification content
    notification.innerHTML = `
        <div class="notification-header">
            <div class="notification-icon">${icons[type] || 'ℹ️'}</div>
            <span>${type.charAt(0).toUpperCase() + type.slice(1)}</span>
        </div>
        <div class="notification-content">${message}</div>
        ${actions ? `<div class="notification-actions">${actions}</div>` : ''}
        ${duration > 0 ? '<div class="notification-progress"></div>' : ''}
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Trigger show animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Auto-dismiss with progress bar
    if (duration > 0) {
        const progressBar = notification.querySelector('.notification-progress');
        if (progressBar) {
            progressBar.style.transition = `transform ${duration}ms linear`;
            setTimeout(() => {
                progressBar.style.transform = 'scaleX(0)';
            }, 100);
        }
        
        setTimeout(() => {
            dismissNotification(notification);
        }, duration);
    }
    
    return notification;
}

function dismissNotification(notification) {
    notification.classList.remove('show');
    notification.classList.add('hide');
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 400);
}

// Enhanced notification for photo session
function showSessionNotification() {
    const actions = `
        <button class="notification-btn" onclick="dismissNotification(this.closest('.notification'))">Cancel</button>
        <button class="notification-btn primary" onclick="dismissNotification(this.closest('.notification'))">Got it!</button>
    `;
    
    showNotification(
        'Photo session starting! Get ready to strike poses. 10 photos will be taken automatically with 10 seconds between each.',
        'info',
        6000,
        actions
    );
}

// Enhanced notification for template upload
function showTemplateUploadNotification() {
    showNotification(
        'Custom template uploaded successfully! Your photos will now use this background.',
        'success',
        3000
    );
}

// Enhanced notification for session complete
function showSessionCompleteNotification() {
    const actions = `
        <button class="notification-btn" onclick="dismissNotification(this.closest('.notification'))">Close</button>
        <button class="notification-btn primary" onclick="dismissNotification(this.closest('.notification'))">Try Templates</button>
    `;
    
    showNotification(
        '10 photos captured! Now select exactly 4 photos to create your custom strip!',
        'success',
        5000,
        actions
    );
}

// Enhanced notification for save success
function showSaveSuccessNotification() {
    showNotification(
        'Strip saved as PNG image! Check your downloads folder.',
        'success',
        3000
    );
}

// Enhanced notification for save error
function showSaveErrorNotification() {
    const actions = `
        <button class="notification-btn" onclick="dismissNotification(this.closest('.notification'))">Close</button>
        <button class="notification-btn primary" onclick="dismissNotification(this.closest('.notification'))">Try Again</button>
    `;
    
    showNotification(
        'Error saving strip. Please try again or check your browser permissions.',
        'error',
        5000,
        actions
    );
}

// Enhanced notification for print preparation
function showPrintNotification() {
    showNotification(
        'Preparing your photobooth strip for printing... Print dialog will open shortly.',
        'info',
        3000
    );
}

// Camera Flash Animation
function triggerCameraFlash() {
    // Create flash overlay
    const flash = document.createElement('div');
    flash.classList.add('camera-flash');
    document.body.appendChild(flash);
    
    // Remove flash after animation
    setTimeout(() => {
        if (flash.parentNode) {
            flash.parentNode.removeChild(flash);
        }
    }, 600);
}

// Camera Shake Animation
function triggerCameraShake() {
    const video = document.getElementById('video');
    video.classList.add('video-shake');
    
    // Remove shake class after animation
    setTimeout(() => {
        video.classList.remove('video-shake');
    }, 300);
}

// Ripple Effect Animation
function triggerRippleEffect() {
    const video = document.getElementById('video');
    const videoRect = video.getBoundingClientRect();
    
    // Create ripple at center of video
    const ripple = document.createElement('div');
    ripple.classList.add('capture-ripple');
    ripple.style.position = 'fixed';
    ripple.style.left = (videoRect.left + videoRect.width / 2) + 'px';
    ripple.style.top = (videoRect.top + videoRect.height / 2) + 'px';
    ripple.style.zIndex = '1000';
    
    document.body.appendChild(ripple);
    
    // Remove ripple after animation
    setTimeout(() => {
        if (ripple.parentNode) {
            ripple.parentNode.removeChild(ripple);
        }
    }, 800);
}

// Photo Captured Success Animation
function showPhotoCapturedAnimation(photoNumber) {
    const capturedElement = document.createElement('div');
    capturedElement.classList.add('photo-captured');
    capturedElement.innerHTML = `📸 Photo ${photoNumber}/10 Captured!`;
    
    document.body.appendChild(capturedElement);
    
    // Remove element after animation
    setTimeout(() => {
        if (capturedElement.parentNode) {
            capturedElement.parentNode.removeChild(capturedElement);
        }
    }, 1200);
}

// Combined Camera Animation (Flash + Shake + Ripple)
function triggerCameraAnimation(photoNumber) {
    // Trigger flash effect
    triggerCameraFlash();
    
    // Trigger camera shake (slight delay for realism)
    setTimeout(() => {
        triggerCameraShake();
    }, 50);
    
    // Trigger ripple effect
    setTimeout(() => {
        triggerRippleEffect();
    }, 100);
    
    // Show photo captured message
    setTimeout(() => {
        showPhotoCapturedAnimation(photoNumber);
    }, 200);
}