document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. Elementos da Página ---
    // (Esta secção está correta e completa)
    const videoPreview = document.getElementById('camera-preview');
    const startBtn = document.getElementById('start-btn');
    const stopBtn = document.getElementById('stop-btn');
    const scrollBtn = document.getElementById('scroll-btn');
    const scriptTextArea = document.getElementById('script-text'); 
    const teleprompter = document.getElementById('teleprompter');
    const textContent = document.getElementById('text-content');
    const downloadArea = document.getElementById('download-area');
    const countdownOverlay = document.getElementById('countdown-overlay');
    const countdownNumber = document.getElementById('countdown-number');
    const speedSlider = document.getElementById('speed-slider'); // <-- AQUI ESTÁ O SLIDER
    const fontPlusBtn = document.getElementById('font-plus-btn');
    const fontMinusBtn = document.getElementById('font-minus-btn');
    const saveScriptBtn = document.getElementById('save-script-btn');
    const loadScriptBtn = document.getElementById('load-script-btn');
    const fileInput = document.getElementById('file-input');
    const importTxtBtn = document.getElementById('import-txt-btn');
    const scrollGuide = document.getElementById('scroll-guide'); 
    const qualitySelect = document.getElementById('quality-select');
    const mirrorBtn = document.getElementById('mirror-btn');
    const setupControls = document.getElementById('setup-controls');
    const portraitSpeedInput = document.getElementById('portrait-speed-multiplier');
    const landscapeSpeedInput = document.getElementById('landscape-speed-multiplier');

    // --- 2. Variáveis de Estado ---
    let mediaRecorder;
    let recordedChunks = [];
    let mediaStream;
    let scrollInterval;
    let currentFontSize = 2.8;

    // --- 3. Função: Atualizar o Texto ---
    function updateTeleprompterText() {
        textContent.innerText = scriptTextArea.value;
    }

    // --- 4. LÓGICA DE SCRIPT (Salvar/Carregar/Importar) ---
    // (Esta secção não muda)
    scriptTextArea.addEventListener('input', updateTeleprompterText);
    saveScriptBtn.addEventListener('click', () => {
        localStorage.setItem('teleprompterScript', scriptTextArea.value);
        alert('Script salvo no navegador!');
    });
    loadScriptBtn.addEventListener('click', () => {
        const savedScript = localStorage.getItem('teleprompterScript');
        if (savedScript) {
            scriptTextArea.value = savedScript;
            updateTeleprompterText();
        } else {
            alert('Nenhum script salvo.');
        }
    });
    (() => {
        const savedScript = localStorage.getItem('teleprompterScript');
        if (savedScript) {
            scriptTextArea.value = savedScript;
            updateTeleprompterText();
        }
    })();
    importTxtBtn.addEventListener('click', () => {
        fileInput.click(); 
    });
    fileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file && file.type === 'text/plain') {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result;
                scriptTextArea.value = text;
                updateTeleprompterText();
            };
            reader.readAsText(file);
        } else {
            alert('Por favor, selecione um ficheiro .txt');
        }
        event.target.value = null; 
    });

    // --- 5. LÓGICA DE AJUSTES (COM MEMÓRIA) ---
    fontPlusBtn.addEventListener('click', () => {
        currentFontSize += 0.2;
        teleprompter.style.fontSize = `${currentFontSize}em`;
        localStorage.setItem('teleprompter_fontSize', currentFontSize); 
    });
    fontMinusBtn.addEventListener('click', () => {
        if (currentFontSize > 1.0) {
            currentFontSize -= 0.2;
            teleprompter.style.fontSize = `${currentFontSize}em`;
            localStorage.setItem('teleprompter_fontSize', currentFontSize); 
        }
    });
    mirrorBtn.addEventListener('click', () => {
        videoPreview.classList.toggle('unmirrored');
        const isUnmirrored = videoPreview.classList.contains('unmirrored');
        mirrorBtn.innerHTML = isUnmirrored ? 
            '<i class="fas fa-sync-alt"></i> Ativar Espelho' : 
            '<i class="fas fa-sync-alt"></i> Remover Espelho';
        localStorage.setItem('teleprompter_mirror', isUnmirrored); 
    });
    qualitySelect.addEventListener('change', () => {
        localStorage.setItem('teleprompter_quality', qualitySelect.value); 
    });
    portraitSpeedInput.addEventListener('change', () => {
        localStorage.setItem('teleprompter_portraitSpeed', portraitSpeedInput.value); 
    });
    landscapeSpeedInput.addEventListener('change', () => {
        localStorage.setItem('teleprompter_landscapeSpeed', landscapeSpeedInput.value); 
    });

    // **** A CORREÇÃO (SALVAR) ESTÁ AQUI ****
    // (Usamos 'input' para salvar assim que o utilizador o move)
    speedSlider.addEventListener('input', () => {
        localStorage.setItem('teleprompter_sliderSpeed', speedSlider.value);
    });
    // ***************************************


    // --- 6. LÓGICA DE GRAVAÇÃO ---
    // (Esta secção não muda)
    startBtn.addEventListener('click', () => {
        startBtn.disabled = true;
        scrollBtn.disabled = true;
        setupControls.classList.add('hidden');

        let count = 3;
        countdownNumber.textContent = count;
        countdownOverlay.style.display = 'flex';

        const countdownTimer = setInterval(() => {
            count--;
            if (count > 0) {
                countdownNumber.textContent = count;
            } else {
                clearInterval(countdownTimer);
                countdownOverlay.style.display = 'none';
                startActualRecording(); 
            }
        }, 1000);
    });

    async function startActualRecording() {
        try {
            const selectedHeight = parseInt(qualitySelect.value, 10);
            const videoConstraints = {
                facingMode: 'user',
                height: { ideal: selectedHeight }
            };
            mediaStream = await navigator.mediaDevices.getUserMedia({
                video: videoConstraints,
                audio: true 
            });

            videoPreview.srcObject = mediaStream;
            recordedChunks = [];
            downloadArea.innerHTML = '';
            
            mediaRecorder = new MediaRecorder(mediaStream);

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    recordedChunks.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const mimeType = mediaRecorder.mimeType;
                const videoBlob = new Blob(recordedChunks, { type: mimeType });
                const extension = mimeType.split('/')[1].split(';')[0];
                const videoUrl = URL.createObjectURL(videoBlob);
                const a = document.createElement('a');
                a.href = videoUrl;
                a.download = `teleprompter_video.${extension}`;
                a.innerHTML = '<i class="fas fa-download"></i> Baixar Vídeo Gravado';
                downloadArea.appendChild(a);
                mediaStream.getTracks().forEach(track => track.stop());
                videoPreview.srcObject = null;
            };

            mediaRecorder.start();
            stopBtn.disabled = false;
            scrollBtn.disabled = false;

        } catch (err) {
            console.error("Erro ao acessar a câmera: ", err);
            if(err.name === "NotAllowedError") {
                alert("Você bloqueou o acesso à câmera/microfone.");
            } else if (err.name === "OverconstrainedError" || err.name === "ConstraintNotSatisfiedError") {
                alert(`Sua câmera não suporta ${qualitySelect.value}p. Tente uma mais baixa.`);
            } else {
                alert("Não foi possível acessar a câmera. Erro: " + err.message);
            }
            startBtn.disabled = false;
            scrollBtn.disabled = true;
            setupControls.classList.remove('hidden');
        }
    }

    stopBtn.addEventListener('click', () => {
        // (Esta secção não muda)
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
        if (scrollInterval) {
            clearInterval(scrollInterval);
            scrollInterval = null;
        }
        teleprompter.scrollTop = 0; 
        startBtn.disabled = false;
        stopBtn.disabled = true;
        scrollBtn.disabled = true;
        setupControls.classList.remove('hidden');
    });

    // --- 7. LÓGICA DE ROLAGEM MANUAL ---
    // (Esta secção não muda)
     scrollBtn.addEventListener('click', () => {
        if (scrollInterval) {
            clearInterval(scrollInterval);
            scrollInterval = null;
            scrollBtn.innerHTML = '<i class="fas fa-angle-double-down"></i> Rolar Texto'; 
        } else {
            scrollBtn.innerHTML = '<i class="fas fa-pause"></i> Parar Rolagem';
            scrollInterval = setInterval(() => {
                
                const speedValue = parseFloat(speedSlider.value);
                let speed;
                const portraitMultiplier = parseFloat(portraitSpeedInput.value) || 3;
                const landscapeMultiplier = parseFloat(landscapeSpeedInput.value) || 2;

                if (window.matchMedia("(orientation: landscape)").matches) {
                    speed = speedValue * landscapeMultiplier; 
                } else {
                    speed = speedValue * portraitMultiplier;
                }
                
                teleprompter.scrollTop += speed;
                
                if (teleprompter.scrollTop + teleprompter.clientHeight >= teleprompter.scrollHeight) {
                    clearInterval(scrollInterval);
                    scrollInterval = null;
                    scrollBtn.innerHTML = '<i class="fas fa-angle-double-down"></i> Rolar Texto';
                }
            }, 50); 
        }
    });

    // --- 8. CARREGAR TODOS OS AJUSTES GUARDADOS ---
    function loadSettings() {
        // (Esta secção foi atualizada)
        const savedFontSize = localStorage.getItem('teleprompter_fontSize');
        if (savedFontSize) {
            currentFontSize = parseFloat(savedFontSize);
            teleprompter.style.fontSize = `${currentFontSize}em`;
        }

        const savedPortraitSpeed = localStorage.getItem('teleprompter_portraitSpeed');
        if (savedPortraitSpeed) {
            portraitSpeedInput.value = savedPortraitSpeed;
        }
        const savedLandscapeSpeed = localStorage.getItem('teleprompter_landscapeSpeed');
        if (savedLandscapeSpeed) {
            landscapeSpeedInput.value = savedLandscapeSpeed;
        }

        // **** A CORREÇÃO (CARREGAR) ESTÁ AQUI ****
        const savedSliderSpeed = localStorage.getItem('teleprompter_sliderSpeed');
        if (savedSliderSpeed) {
            speedSlider.value = savedSliderSpeed;
        }
        // ***************************************

        const savedQuality = localStorage.getItem('teleprompter_quality');
        if (savedQuality) {
            qualitySelect.value = savedQuality;
        }

        const savedMirror = localStorage.getItem('teleprompter_mirror') === 'true';
        if (savedMirror) {
            videoPreview.classList.add('unmirrored');
            mirrorBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Ativar Espelho';
        } else {
            videoPreview.classList.remove('unmirrored');
            mirrorBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Remover Espelho';
        }
    }

    loadSettings();

});