const { ipcRenderer, shell } = require('electron');
const path = require('path');

// Caminho base para os executáveis de suporte
const BASE_EXEC_DIR = 'C:\\Users\\Public\\EasySoft\\Executaveis';

// Estado global de contexto
let supportContext = {
    userName: '',
    ticketSubject: ''
};

// Variavel para controlar estado do ticket (para protecao de fechamento)
let isTicketOpen = false;

// --- 1. FUNÇÕES AUXILIARES (Escopo Global) ---

function addMessage(text, type) {
    const messageContainer = document.getElementById('messageContainer');
    const div = document.createElement('div');
    div.classList.add('message', type);
    
    const p = document.createElement('p');
    p.innerText = text;
    
    const time = document.createElement('span');
    time.classList.add('time');

    const now = new Date();
    const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    time.innerText = timeString;

    div.appendChild(p);
    div.appendChild(time);
    
    messageContainer.appendChild(div);
    messageContainer.scrollTop = messageContainer.scrollHeight;

    const sender = type === 'sent' ? supportContext.userName : 'SUPORTE';
    ipcRenderer.send('log-message', sender, text, timeString);
}

function sendMessageToApi(messageText) {
    const payload = { user: supportContext.userName, message: messageText };
    console.log('API Payload ready:', payload); 

    setTimeout(() => {
        addMessage("Resposta simulada: Sua mensagem foi registrada.", "received");
    }, 1000);
}

function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const text = messageInput.value.trim();
    
    if (text !== "") {
        addMessage(text, 'sent');
        messageInput.value = "";
        messageInput.focus();
        sendMessageToApi(text);
    }
}

function resetChatState() {
    // Reseta Variaveis
    supportContext.userName = '';
    supportContext.ticketSubject = '';
    isTicketOpen = false;

    // Reseta UI
    document.getElementById('messageContainer').innerHTML = ''; 
    document.getElementById('messageInput').value = ''; 
    document.getElementById('comments').value = ''; 
    document.getElementById('clientName').value = ''; 
    document.getElementById('issueSubject').value = ''; 
    
    const radios = document.querySelectorAll('input[name="rating"]');
    radios.forEach(r => r.checked = false);
    
    // Garante que o menu suspenso esteja fechado
    const dropdown = document.getElementById('remoteDropdown');
    if(dropdown) dropdown.classList.remove('show');

    // Mensagem Inicial
    const initialNotice = `
        <div class="system-notice">
            Seu chamado está sendo atendido. Envie sua primeira mensagem!
        </div>`;
    document.getElementById('messageContainer').innerHTML = initialNotice;

    // Troca telas
    document.getElementById('mainChatContainer').style.display = 'none';
    document.getElementById('contextOverlay').style.display = 'flex'; 
}


// --- 2. INICIALIZAÇÃO SEGURA (DOMContentLoaded) ---

document.addEventListener('DOMContentLoaded', () => {
    
    // --- CAPTURA DE ELEMENTOS ---
    // Botoes Principais
    const startChatBtn = document.getElementById('startChatBtn');
    const btnEndChat = document.getElementById('btnEndChat');
    const sendBtn = document.getElementById('sendBtn');
    const messageInput = document.getElementById('messageInput');
    const attachBtn = document.getElementById('attachBtn');
    const fileInput = document.getElementById('fileInput');
    
    // Controles Janela
    const minBtn = document.getElementById('minBtn');
    const maxBtn = document.getElementById('maxBtn');
    const closeBtn = document.getElementById('closeBtn');

    // Feedback Modal
    const btnSolved = document.getElementById('btnSolved');
    const btnNotSolved = document.getElementById('btnNotSolved');
    const feedbackModal = document.getElementById('feedbackModal');

    // Menu Suspenso (Novos)
    const btnRemoteMenu = document.getElementById('btnRemoteMenu');
    const remoteDropdown = document.getElementById('remoteDropdown');
    const btnAnyDesk = document.getElementById('btnAnyDesk');
    const btnTeamViewer = document.getElementById('btnTeamViewer');
    const btnEasyRemote = document.getElementById('btnEasyRemote');
    const btnRustDesk = document.getElementById('btnRustDesk');

    // --- FUNÇÕES DE FLUXO ---

    function endChat() {
        // Limpa erro anterior do modal
        const err = document.getElementById('feedbackError');
        if(err) err.style.display = 'none';
        
        feedbackModal.style.display = 'flex';
    }

    function submitFeedback(isSolved) {
        const selectedRating = document.querySelector('input[name="rating"]:checked');
        const ratingValue = selectedRating ? selectedRating.value : 0;
        const comments = document.getElementById('comments').value.trim();
        const feedbackError = document.getElementById('feedbackError');

        if (ratingValue == 0) {
            if (feedbackError) {
                feedbackError.innerText = "Por favor, selecione uma nota (1 a 5 estrelas).";
                feedbackError.style.display = 'block';
            }
            return;
        }

        const finalLog = {
            rating: ratingValue,
            solved: isSolved ? 'Sim' : 'Não',
            comments: comments,
            ticket: supportContext.ticketSubject,
            user: supportContext.userName
        };

        console.log("FEEDBACK ENVIADO:", finalLog);
        addMessage(`Obrigado pelo seu feedback. Chamado encerrado.`, 'system');
        
        feedbackModal.style.display = 'none';
        
        ipcRenderer.send('close-active-log');
        resetChatState();
        ipcRenderer.send('app-hide');
    }

    function submitContext() {
        const name = document.getElementById('clientName').value.trim();
        const subject = document.getElementById('issueSubject').value.trim();
        const errorMsg = document.getElementById('loginError');

        if (name === "" || subject === "") {
            if (errorMsg) {
                errorMsg.innerText = "Por favor, preencha todos os campos.";
                errorMsg.style.display = 'block';
            }
            return;
        }
        if (errorMsg) errorMsg.style.display = 'none';

        supportContext.userName = name;
        supportContext.ticketSubject = subject;
        isTicketOpen = true; // Marca que o ticket esta aberto

        ipcRenderer.send('open-new-log');
        
        document.getElementById('contextOverlay').style.display = 'none';
        document.getElementById('mainChatContainer').style.display = 'flex';
        document.getElementById('chatTitle').innerText = supportContext.ticketSubject;
        
        const now = new Date();
        const timeString = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`;
        ipcRenderer.send('log-message', 'SISTEMA', `Novo chamado aberto por ${name} - Assunto: ${subject}`, timeString);
        
        addMessage(`Chamado aberto com sucesso. Aguarde a conexão.`, 'system');
    }

    function attemptCloseWindow() {
        if (isTicketOpen) {
            const confirmClose = confirm("ATENÇÃO: Você tem um chamado em aberto!\n\nSe fechar agora, você não verá novas mensagens.\n\nDeseja esconder a janela mesmo assim?");
            if (!confirmClose) return;
        }
        ipcRenderer.send('window-control', 'close');
    }

    // --- ASSINATURA DE EVENTOS ---

    // 1. Controles da Janela (Title Bar)
    if(minBtn) minBtn.addEventListener('click', () => { ipcRenderer.send('window-control', 'minimize'); });
    if(maxBtn) maxBtn.addEventListener('click', () => { ipcRenderer.send('window-control', 'maximize'); });
    if(closeBtn) closeBtn.addEventListener('click', attemptCloseWindow);

    // 2. Fluxo Principal
    if(startChatBtn) startChatBtn.addEventListener('click', submitContext);
    if(btnEndChat) btnEndChat.addEventListener('click', endChat);
    if(sendBtn) sendBtn.addEventListener('click', sendMessage);
    
    // 3. Feedback
    if(btnSolved) btnSolved.addEventListener('click', () => submitFeedback(true));
    if(btnNotSolved) btnNotSolved.addEventListener('click', () => submitFeedback(false));

    // 4. Inputs (Enter e Anexo)
    if(messageInput) {
        messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendMessage();
            }
        });
    }
    if(attachBtn) {
        attachBtn.addEventListener('click', () => { if(fileInput) fileInput.click(); });
    }
    if(fileInput) {
        fileInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                addMessage(`Arquivo selecionado: ${file.name}`, 'system');
                event.target.value = null; 
            }
        });
    }

    // 5. Menu Suspenso (Dropdown)
    if (btnRemoteMenu && remoteDropdown) {
        // Toggle Menu
        btnRemoteMenu.addEventListener('click', (e) => {
            e.stopPropagation();
            remoteDropdown.classList.toggle('show');
        });

        // Fechar ao clicar fora
        document.addEventListener('click', (e) => {
            if (!remoteDropdown.contains(e.target) && e.target !== btnRemoteMenu) {
                remoteDropdown.classList.remove('show');
            }
        });

        // Cliques nos Itens do Menu (Usando caminhos centralizados)
        if (btnAnyDesk) {
            btnAnyDesk.addEventListener('click', () => {
                shell.openExternal(path.join(BASE_EXEC_DIR, 'AnyDesk.exe'))
                    .catch(() => shell.openExternal('anydesk://')); // Fallback protocolo
                remoteDropdown.classList.remove('show');
            });
        }
        if (btnTeamViewer) {
            btnTeamViewer.addEventListener('click', () => {
                shell.openExternal(path.join(BASE_EXEC_DIR, 'Suporte-idchpqujmy.exe'));
                remoteDropdown.classList.remove('show');
            });
        }
        if (btnEasyRemote) {
            btnEasyRemote.addEventListener('click', () => {
                shell.openExternal(path.join(BASE_EXEC_DIR, 'EasySoftAcessoRemoto.exe'));
                remoteDropdown.classList.remove('show');
            });
        }
        if (btnRustDesk) {
            btnRustDesk.addEventListener('click', () => {
                shell.openExternal(path.join(BASE_EXEC_DIR, 'RustDesk.exe'));
                remoteDropdown.classList.remove('show');
            });
        }
    }

    // 6. Listener Global do Main (Alt+F4)
    ipcRenderer.on('request-close-action', () => {
        attemptCloseWindow();
    });

    // Inicializacao final
    resetChatState();
});