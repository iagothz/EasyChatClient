const { app, BrowserWindow, Menu, shell, ipcMain, Tray } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let tray = null;
let isQuitting = false;
let activeLogStream = null;

const BASE_EXEC_DIR = 'C:\\Users\\Public\\EasySoft\\Executaveis';
const LOG_FOLDER_NAME = 'Log_SuporteChat';
const LOG_DIR = path.join(BASE_EXEC_DIR, LOG_FOLDER_NAME);

// --- FUNCOES DE LOG ---
function logMessageToFile(sender, message, timestamp) {
  try {
    if (!activeLogStream) return; 
    const logEntry = `[${timestamp}] [${sender}]: ${message}\n`;
    activeLogStream.write(logEntry);
  } catch (error) {
    console.error("ERRO CRITICO AO ESCREVER LOG:", error.message);
  }
}

function openNewLogStream() {
  closeActiveLogStream();
  try {
    if (!fs.existsSync(LOG_DIR)) {
        fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    const logFileName = `chat_${new Date().toISOString().replace(/:/g, '-')}.txt`;
    const fullLogPath = path.join(LOG_DIR, logFileName);
    activeLogStream = fs.createWriteStream(fullLogPath, { flags: 'a' });
    activeLogStream.write(`[${new Date().toLocaleTimeString()}] --- NOVO CHAMADO INICIADO ---\n`);
  } catch (error) {
    console.error("ERRO: Falha ao abrir log.", error.message);
    activeLogStream = null;
  }
}

function closeActiveLogStream() {
  if (activeLogStream) {
    activeLogStream.end(`[${new Date().toLocaleTimeString()}] --- CHAMADO ENCERRADO ---\n\n`);
    activeLogStream = null;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 650,
    show: true,
    frame: false,
    title: 'Suporte EasySoft',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.setMenuBarVisibility(true);
  mainWindow.loadFile('index.html');

  // --- LOGICA DE FECHAMENTO ---
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      return false;
    }
  });
  
  mainWindow.once('ready-to-show', () => {
      mainWindow.show();
  });

  // Listener IPC para os botoes da barra customizada
  ipcMain.on('window-control', (event, action) => {
    if (!mainWindow) return;
    switch (action) {
      case 'minimize':
        mainWindow.minimize();
        break;
      case 'maximize':
        if (mainWindow.isMaximized()) mainWindow.unmaximize();
        else mainWindow.maximize();
        break;
      case 'close':
        mainWindow.hide();
        break;
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  const iconPath = path.join(__dirname, 'icon.ico');
  tray = new Tray(iconPath);
  
  const contextMenu = Menu.buildFromTemplate([
    { 
        label: 'Abrir Chat', 
        click: () => mainWindow.show() 
    },
    { 
        label: 'Encerrar Completamente', 
        click: () => {
          isQuitting = true;
          app.quit();
        } 
    }
  ]);
  
  tray.setToolTip('Suporte EasySoft');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
      if (mainWindow.isVisible()) mainWindow.hide();
      else mainWindow.show();
  });

  Menu.setApplicationMenu(null);

  // --- LISTENERS IPC ---
  ipcMain.on('log-message', (event, sender, message, timestamp) => {
    logMessageToFile(sender, message, timestamp);
  });

  // --- MUDANÇA AQUI: Listener para ESCONDER (Hide) ao invés de minimizar ---
  ipcMain.on('app-hide', () => {
    if (mainWindow) {
        mainWindow.hide(); 
    }
  });

  ipcMain.on('open-new-log', openNewLogStream);
  ipcMain.on('close-active-log', closeActiveLogStream);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
    // Mantem rodando
});

app.on('will-quit', () => {
    closeActiveLogStream();
});