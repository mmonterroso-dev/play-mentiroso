document.addEventListener('DOMContentLoaded', () => {

    const setupSection = document.getElementById('setup-section');
    const namesSection = document.getElementById('names-section');
    const modesSection = document.getElementById('modes-section');
    const gameplaySection = document.getElementById('gameplay-section');
    
    const inputPlayers = document.getElementById('num-players');
    const inputImpostors = document.getElementById('num-impostors');
    const playersList = document.getElementById('players-list');
    
    const btnGenerate = document.getElementById('btn-generate');
    const btnConfirmNames = document.getElementById('btn-confirm-names');
    const btnModeProm = document.getElementById('btn-mode-prom');
    const btnModeFood = document.getElementById('btn-mode-food');
    const btnModeObjects = document.getElementById('btn-mode-objects');
    
    const card = document.getElementById('game-card');
    const progressBar = document.getElementById('hold-progress');
    const turnIndicator = document.getElementById('turn-indicator');
    const secretWordDisplay = document.getElementById('secret-word');

    const btnChangeWord = document.getElementById('btn-change-word');


    let gameState = {
        players: [], 
        totalImpostors: 1,
        secretWord: "",
        currentPlayerIndex: 0,
        promWords: [] 
    };

    let holdTimer = null;
    let holdDuration = 1500; // 1.5 segundos
    let isCardRevealed = false;

    btnGenerate.addEventListener('click', () => {
        let pCount = parseInt(inputPlayers.value);
        let iCount = parseInt(inputImpostors.value);

        if (isNaN(pCount)) pCount = 3;
        if (isNaN(iCount)) iCount = 1;

        if (pCount < 3 || pCount > 15) {
            alert("⚠️ El número de jugadores debe ser entre 3 y 15.");
            return;
        }
        if (iCount < 1 || iCount > 3) {
            alert("⚠️ El número de impostores debe ser entre 1 y 3.");
            return;
        }
        if (iCount >= pCount) {
            alert("⚠️ Debe haber más jugadores inocentes que impostores.");
            return;
        }

        gameState.totalImpostors = iCount;
        
        playersList.innerHTML = '';
        for (let i = 1; i <= pCount; i++) {
            const input = document.createElement('input');
            input.type = 'text';
            input.placeholder = `Jugador ${i}`;
            input.className = 'player-name-input';
            input.setAttribute('autocomplete', 'off');
            input.setAttribute('spellcheck', 'false');
            playersList.appendChild(input);
        }

        setupSection.classList.add('hidden');
        namesSection.classList.remove('hidden');
    });

    btnConfirmNames.addEventListener('click', () => {
        const inputs = document.querySelectorAll('.player-name-input');
        const tempNames = [];
        let valid = true;

        inputs.forEach(inp => {
            if (!inp.value.trim()) {
                valid = false;
                inp.style.borderBottom = "2px solid var(--neon-pink)";
            } else {
                tempNames.push(inp.value.trim());
                inp.style.borderBottom = "2px solid var(--neon-blue)";
            }
        });

        if (!valid) {
            alert("¡Por favor, ponle nombre a todos!");
            return;
        }

        gameState.players = tempNames.map(name => ({ name: name, isImpostor: false }));
        namesSection.classList.add('hidden');
        modesSection.classList.remove('hidden');
    });

    btnChangeWord.addEventListener('click', () => {
        if (confirm("¿Quieres cambiar la palabra y reiniciar la ronda?")) {
            newWordRound();
        }
    });

    btnModeProm.addEventListener('click', async () => {
        try {
            const response = await fetch('promocion.json');
            if (!response.ok) throw new Error("Error cargando JSON");
            gameState.promWords = await response.json();
            
            if (gameState.promWords.length === 0) {
                alert("El archivo de nombres está vacío.");
                return;
            }
            startGameRound();
        } catch (error) {
            alert("Error: No se encontró 'promocion.json'.");
        }
    });

    btnModeFood.addEventListener('click', async () => {
        try {
            const response = await fetch('comidas.json');
            if (!response.ok) throw new Error("Error cargando JSON");
            gameState.promWords = await response.json();
            
            if (gameState.promWords.length === 0) {
                alert("El archivo de comidas está vacío.");
                return;
            }
            startGameRound();
        } catch (error) {
            alert("Error: No se encontró 'comidas.json'.");
        }
    });

    btnModeObjects.addEventListener('click', async () => {
        try {
            const response = await fetch('objetos.json');
            if (!response.ok) throw new Error("Error cargando JSON");
            gameState.promWords = await response.json();
            
            if (gameState.promWords.length === 0) {
                alert("El archivo de objetos está vacío.");
                return;
            }
            startGameRound();
        } catch (error) {
            alert("Error: No se encontró 'objetos.json'.");
        }
    });

    function startGameRound() {
        const randomIndex = Math.floor(Math.random() * gameState.promWords.length);
        gameState.secretWord = gameState.promWords[randomIndex];

        gameState.players.forEach(p => p.isImpostor = false);

        let availableIndices = [...Array(gameState.players.length).keys()];
        let assigned = 0;

        while (assigned < gameState.totalImpostors) {
            const randomPos = Math.floor(Math.random() * availableIndices.length);
            const playerIndex = availableIndices[randomPos];
            
            gameState.players[playerIndex].isImpostor = true;
            availableIndices.splice(randomPos, 1);
            assigned++;
        }

        gameState.currentPlayerIndex = 0;
        modesSection.classList.add('hidden');
        gameplaySection.classList.remove('hidden');
        updateTurnUI();
    }

    function newWordRound() {
        const randomIndex = Math.floor(Math.random() * gameState.promWords.length);
        gameState.secretWord = gameState.promWords[randomIndex];
        gameState.players.forEach(p => p.isImpostor = false);
        let availableIndices = [...Array(gameState.players.length).keys()];
        let assigned = 0;

        while (assigned < gameState.totalImpostors) {
            const randomPos = Math.floor(Math.random() * availableIndices.length);
            const playerIndex = availableIndices[randomPos];
            gameState.players[playerIndex].isImpostor = true;
            availableIndices.splice(randomPos, 1);
            assigned++;
        }
        gameState.currentPlayerIndex = 0;
        updateTurnUI();
    }   

    function updateTurnUI() {
        if (gameState.currentPlayerIndex >= gameState.players.length) {
            finishDistribution();
            return;
        }

        const player = gameState.players[gameState.currentPlayerIndex];
        turnIndicator.textContent = `Turno de: ${player.name}`;
        
        card.classList.remove('flipped');
        isCardRevealed = false;
        progressBar.style.width = '0%';
        secretWordDisplay.textContent = "...";
    }

    function revealRole() {
        const player = gameState.players[gameState.currentPlayerIndex];
        
        if (player.isImpostor) {
            secretWordDisplay.textContent = "IMPOSTOR";
            secretWordDisplay.style.color = "var(--neon-pink)";
        } else {
            secretWordDisplay.textContent = gameState.secretWord;
            secretWordDisplay.style.color = "var(--neon-green)";
        }

        card.classList.add('flipped');
        isCardRevealed = true;
        if (navigator.vibrate) navigator.vibrate(50);
    }

    function finishDistribution() {
        gameplaySection.innerHTML = `
            <div class="game-panel">
                <h2 style="color:var(--neon-green)">¡Todos saben su rol!</h2>
                <p>Empiecen a preguntar...</p>
                <div style="margin: 30px 0; font-size: 2rem;">🕵️‍♂️ 💬 🕵️‍♀️</div>
                <button id="btn-reveal-impostor" class="btn-neon big">REVELAR IMPOSTOR</button>
            </div>
        `;

        document.getElementById('btn-reveal-impostor').addEventListener('click', showResults);
    }

    function showResults() {
        const impostors = gameState.players.filter(p => p.isImpostor);
        
        let html = `
            <div class="game-panel">
                <div class="result-title">La palabra secreta era:</div>
                <div class="reveal-word">${gameState.secretWord}</div>
                
                <hr style="border-color: var(--glass-bg); margin: 20px 0;">
                
                <div class="result-title">El impostor era:</div>
        `;

        impostors.forEach(imp => {
            html += `<div class="impostor-name">${imp.name}</div>`;
        });

        html += `
                <button onclick="location.reload()" class="btn-neon" style="margin-top:30px">Menú Principal</button>
            </div>
        `;

        gameplaySection.innerHTML = html;
    }

    function startHold(e) {
        if (isCardRevealed) return;
        card.classList.add('shaking');
        progressBar.style.transition = `width ${holdDuration}ms linear`;
        progressBar.style.width = '100%';

        holdTimer = setTimeout(() => {
            card.classList.remove('shaking');
            revealRole();
        }, holdDuration);
    }

    function endHold(e) {
        if (isCardRevealed) {
            e.preventDefault();
            gameState.currentPlayerIndex++;
            updateTurnUI();
            return;
        }

        clearTimeout(holdTimer);
        card.classList.remove('shaking');
        progressBar.style.transition = 'width 0.2s linear';
        progressBar.style.width = '0%';
    }

    ['mousedown', 'touchstart'].forEach(evt => card.addEventListener(evt, startHold));
    ['mouseup', 'mouseleave', 'touchend'].forEach(evt => card.addEventListener(evt, endHold));
});