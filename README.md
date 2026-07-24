# 📋 Agendamento de Tarefas

Aplicativo mobile de gerenciamento de tarefas e listas de compras, construído com **React Native** e **Expo SDK 56**. Desenvolvido para Android, iOS e Web, com interface moderna, modo escuro e sistema de alarmes/notificações nativas.

---

## ✨ Funcionalidades

### 📝 Gerenciamento de Tarefas
- Crie tarefas com título, descrição e lembrete
- Agende notificações com data e hora personalizadas
- Configure recorrência: **Diária**, **Semanal**, **Mensal** ou **Anual**
- Opção de aviso antecipado (24h antes do vencimento)
- Marque tarefas como concluídas com um toque
- Exclua tarefas com confirmação de segurança

### 🔔 Sistema de Alarmes e Notificações
- Notificações locais com prioridade máxima (som + vibração)
- Canal de alarme dedicado no Android (`AndroidImportance.MAX`)
- Popup interativo com opções "Concluir Tarefa" e "Fechar" quando o app está em primeiro plano
- Botões de ação rápida na notificação em segundo plano
- Cancelamento automático de notificações ao concluir/excluir tarefas
- Botão de teste de alarme integrado na Central de Ajuda

### 🔍 Filtros Inteligentes
- **Gerais** — Exibe todas as tarefas cadastradas
- **Diárias** — Somente tarefas com recorrência diária
- **Mensais** — Somente tarefas com recorrência mensal
- **Anuais** — Somente tarefas com recorrência anual

### 🛒 Lista de Compras
- Crie múltiplas listas de compras (ex: Supermercado, Farmácia)
- Adicione produtos com nome e quantidade
- Marque itens como comprados (riscado visual)
- Menu contextual (⋮) para renomear ou excluir listas e produtos
- Barra de progresso visual por lista

### 🌗 Modo Escuro
- Alternância manual entre tema claro e escuro
- Ícone intuitivo de lua/sol no canto superior direito
- Aplicado em todas as telas do aplicativo

### ℹ️ Central de Ajuda
- Guia completo de uso com cards estilizados por funcionalidade
- Botão de teste de alarme para validar notificações
- Acessível pela barra de navegação inferior

---

## 🏗️ Arquitetura do Projeto

```
AgendamentoTarefas/
├── App.js                          # Componente raiz e lógica principal
├── index.js                        # Ponto de entrada do app
├── global.css                      # Estilos globais (Tailwind)
├── app.json                        # Configurações do Expo
├── eas.json                        # Configurações do EAS Build
├── tailwind.config.js              # Configuração do TailwindCSS
├── babel.config.js                 # Configuração do Babel
├── metro.config.js                 # Configuração do Metro bundler
├── package.json                    # Dependências do projeto
│
├── assets/                         # Ícones e imagens do app
│   ├── icon.png
│   ├── android-icon-foreground.png
│   ├── android-icon-background.png
│   ├── android-icon-monochrome.png
│   ├── splash-icon.png
│   └── favicon.png
│
└── components/                     # Componentes reutilizáveis
    ├── AddTaskModal.js              # Modal de criação de tarefas
    ├── BottomTabBar.js              # Barra de navegação inferior flutuante
    ├── FilterBar.js                 # Barra de filtros (Gerais, Diárias, etc.)
    ├── HelpScreen.js                # Tela da Central de Ajuda
    ├── ShoppingListsScreen.js       # Tela de Listas de Compras
    ├── TaskItem.js                  # Card individual de tarefa
    ├── TaskList.js                  # Lista de tarefas (FlatList)
    └── WelcomeScreen.js             # Tela de boas-vindas (nome do usuário)
```

---

## 🛠️ Tecnologias Utilizadas

| Tecnologia | Versão | Uso |
|---|---|---|
| **React Native** | 0.85.3 | Framework de interface mobile |
| **Expo SDK** | 56 | Plataforma de desenvolvimento |
| **NativeWind** | 4.2.5 | Tailwind CSS para React Native |
| **TailwindCSS** | 3.3.2 | Sistema de design utilitário |
| **expo-notifications** | 56.0.18 | Notificações e alarmes locais |
| **AsyncStorage** | 2.2.0 | Persistência de dados local |
| **DateTimePicker** | 9.1.0 | Seletor nativo de data/hora |
| **date-fns** | 4.4.0 | Formatação de datas (pt-BR) |
| **Ionicons** | via @expo/vector-icons | Ícones vetoriais |
| **React Native Reanimated** | 4.3.1 | Animações fluidas |

---

## 🚀 Como Rodar o Projeto

### Pré-requisitos
- [Node.js](https://nodejs.org/) (v18 ou superior)
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- [EAS CLI](https://docs.expo.dev/build/setup/) (para builds nativas)

### Instalação

```bash
# Clone o repositório
git clone <url-do-repositorio>
cd AgendamentoTarefas

# Instale as dependências
npm install
```

### Executando em modo de desenvolvimento

```bash
# Inicia o servidor de desenvolvimento
npm start

# Ou para plataformas específicas:
npm run android    # Android (requer emulador ou dispositivo conectado)
npm run ios        # iOS (requer macOS + Xcode)
npm run web        # Navegador web
```

### Gerando APK para Android

```bash
# Build de preview (APK para teste direto)
eas build -p android --profile preview

# Build de produção (AAB para Play Store)
eas build -p android --profile production
```

---

## 📱 Plataformas Suportadas

| Plataforma | Status | Observações |
|---|---|---|
| **Android** | ✅ Completo | Notificações, alarmes e modo escuro funcionais |
| **iOS** | ✅ Compatível | Suporte a tablet incluso |
| **Web** | ⚠️ Parcial | Interface funcional; notificações não disponíveis |

---

## 💾 Armazenamento de Dados

Todos os dados são armazenados **localmente** no dispositivo via `AsyncStorage`:

| Chave | Conteúdo |
|---|---|
| `@userName` | Nome do usuário (string) |
| `@tasks` | Lista de tarefas (JSON array) |
| `@shoppingLists` | Listas de compras (JSON array) |

> **Nota:** O app possui proteção contra dados corrompidos — se o `AsyncStorage` contiver dados inválidos, eles são automaticamente limpos para evitar crashes na inicialização.

---

## 🔔 Configuração de Notificações

O sistema de notificações utiliza dois tipos de triggers:

- **`timeInterval`** — Para notificações únicas (dispara após X segundos)
- **`calendar`** — Para notificações recorrentes (diária, semanal, mensal, anual)

Canal Android configurado:
- **Nome:** Alarmes de Tarefas
- **Importância:** MAX
- **Vibração:** Padrão [0, 250, 250, 250]
- **Som:** Padrão do sistema
- **Bypass DND:** Ativado

---

## 📄 Licença

Este projeto está licenciado sob a [Licença MIT](LICENSE).
