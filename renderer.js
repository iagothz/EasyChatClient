const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messageContainer = document.getElementById('messageContainer');
const fileInput = document.getElementById('fileInput'); // Novo
const attachBtn = document.getElementById('attachBtn'); // Novo

// Função para adicionar mensagem na tela
function addMessage(text, type) {
    const div = document.createElement('div');
    div.classList.add('message', type);
    
    const p = document.createElement('p');
    p.innerText = text;
    
    const time = document.createElement('span');
    time.classList.add('time');
    const now = new Date();
    time.innerText = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;

    div.appendChild(p);
    div.appendChild(time);
    
    messageContainer.appendChild(div);
    
    messageContainer.scrollTop = messageContainer.scrollHeight;
}

// Função de Enviar
function sendMessage() {
    const text = messageInput.value.trim();
    if (text !== "") {
        addMessage(text, 'sent');
        
        messageInput.value = "";
        messageInput.focus();

        // Simula uma resposta automática:
        setTimeout(() => {
            addMessage("Recebemos sua mensagem. Um atendente logo responderá.", "received");
        }, 1000);
    }
}

// --- NOVO: Lógica de Anexo ---

// Aciona o input de arquivo escondido quando o botão estilizado é clicado
attachBtn.addEventListener('click', () => {
    fileInput.click();
});

// Manipula o arquivo selecionado
fileInput.addEventListener('change', handleFileSelection);

function handleFileSelection(event) {
    const file = event.target.files[0];
    if (file) {
        // Mostra uma mensagem no log confirmando que o arquivo foi pego
        addMessage(`Arquivo selecionado para envio: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`, 'system');
        
        // Limpar o input type="file" para permitir que o mesmo arquivo seja selecionado novamente
        event.target.value = null; 

        // FUTURO: Aqui é onde você usaria o IPC para enviar o caminho do arquivo para o main.js
    }
}

// --- FIM NOVO ---

// Eventos de Envio (mantidos)
sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});