const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 650,
    title: 'Suporte EasySoft',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  // Garante que o menu padrao do topo (Arquivo, Editar...) seja visivel
  mainWindow.setMenuBarVisibility(true);

  mainWindow.loadFile('index.html');

  mainWindow.on('close', (event) => {
    // Permite fechar a janela normalmente, pois nao pediram a logica de bandeja
  });
}

app.whenReady().then(() => {
  createWindow();

  // --- LOGICA DE CRIACAO DO MENU NATIVO ---
  const template = [
    {
      label: 'Acessos Remotos',
      submenu: [
        {
          label: 'AnyDesk',
          // Tenta abrir o protocolo AnyDesk://
          click: () => { shell.openExternal('anydesk://'); }
        },
        {
          label: 'TeamViewer',
          // Abre o link oficial de download, pois o protocolo pode variar
          click: () => { shell.openExternal('https://www.teamviewer.com/en/download/'); }
        },
        {
          type: 'separator'
        },
        {
          label: 'EasySoft Acesso Remoto',
          // Assume o caminho publico do seu outro projeto
          click: () => {
            const easySoftRemotePath = 'C:\\Users\\Public\\EasySoft\\Executaveis\\EasySoftAcessoRemoto.exe';
            shell.openExternal(easySoftRemotePath);
          }
        },
        {
          label: 'RustDesk',
          // Assume uma instalacao padrao
          click: () => { shell.openExternal('C:\\Program Files\\RustDesk\\RustDesk.exe'); }
        }
      ]
    },
    {
      label: 'Ajuda',
      submenu: [
        { role: 'toggleDevTools', label: 'Inspecionar Elementos' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
  // --- FIM DA LOGICA DE MENU ---


  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});