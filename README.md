# Nexora AI · Frontend

Interface React para o backend Flask Nexora Analytics. O frontend não cria dados locais nem altera o banco ou os contratos da API.

## Requisitos

- Node.js 18 ou superior
- Backend Flask disponível em `http://localhost:5000` (ou URL configurada)

## Instalação e execução

```powershell
npm install
npm run dev
```

Execute os comandos na raiz deste projeto. Em desenvolvimento local, o Vite inicia em `http://localhost:5173` e usa `http://localhost:5000/api` como padrão da API. Para outro ambiente, configure `VITE_API_URL` no `.env` local. Esse arquivo não deve ser versionado.

O arquivo `.env.example` é um modelo da URL pública usada no build de produção; não o copie para desenvolvimento local sem substituir o valor de exemplo.

## Apresentação pelo celular

Abra **Apresentação** na navegação para exibir um QR code que abre a tela de login no celular. No modo local, inicie o Vite acessível pela rede:

```powershell
npm run dev -- --host 0.0.0.0
```

Conecte o celular à mesma rede Wi-Fi do computador. Se a página estiver aberta em `localhost`, o frontend seleciona um endereço IPv4 privado disponível para o QR code; se houver mais de um, escolha o endereço da rede Wi-Fi. Configure o `.env` local com `VITE_API_URL=http://<IP-DO-COMPUTADOR>:5000/api`, substitua o IP se ele mudar e reinicie o Vite para aplicar. O `.env` é ignorado pelo Git, então endereços locais não entram na configuração versionada. Permita conexões do Vite e do backend no firewall, se solicitado. Para apresentações públicas, publique o frontend em HTTPS e configure `VITE_API_URL` com a URL pública HTTPS da API.

O QR code não contém tokens nem credenciais. A pessoa que escanear precisará entrar com sua própria conta.

Para validar ou servir a versão de produção:

```powershell
npm test
npm run build
npm run preview
```

`npm test` executa os testes de contrato do cliente HTTP e as regras de apresentação de taxas, origens e payloads com o runner nativo do Node.js.

## Publicação na Vercel com API no Render

1. Publique a API Flask e o PostgreSQL separadamente no Render e confirme a URL pública HTTPS da API.
2. Na Vercel, importe o repositório GitHub deste frontend como um novo projeto. Use a raiz do repositório como **Root Directory**, o preset **Vite**, `npm run build` como **Build Command** e `dist` como **Output Directory**.
3. Em **Project Settings → Environment Variables**, defina `VITE_API_URL` como `https://<URL-PUBLICA-DA-API-NO-RENDER>/api` para **Production**. Configure-a também para **Preview** se as implantações de preview forem usar uma API disponível. Não coloque JWTs, senhas, chaves Gemini ou outros segredos em variáveis `VITE_`.
4. Faça uma nova implantação depois de salvar a variável: valores `VITE_*` são incorporados durante o build.
5. Copie o domínio HTTPS atribuído pela Vercel e adicione sua origem exata, sem caminho ou barra final (por exemplo, `https://<NOME-DO-PROJETO>.vercel.app`), a `CORS_ORIGINS` no Render. Se usar um domínio personalizado, adicione também sua origem HTTPS. Implantações preview podem usar outros subdomínios e precisam ser permitidas separadamente se forem chamar a API.

O arquivo `vercel.json` configura o fallback para `index.html`, permitindo abrir e atualizar rotas do React Router diretamente. O QR code de uma publicação pública usa a origem HTTPS atual e abre `/login`; ele não inclui query string, token, sessão ou credenciais. A descoberta de endereços IPv4 privados fica limitada à apresentação local no Vite.

Os serviços gratuitos do Render podem suspender a API quando ociosa, aumentando o tempo da primeira resposta. O PostgreSQL gratuito tem prazo de expiração e não deve ser tratado como armazenamento permanente para dados reais; planeje backups e um serviço persistente apropriado antes de uso real.

## Telas

- Login e cadastro de analista
- Dashboard com totais e série mensal vindos da API
- Publicações com busca e filtros de período, formato e tema
- Campanhas com operações CRUD e gerenciamento de publicações, métricas e conversões
- Funil de conversão
- Inteligência com recomendações e comparações descritivas
- Laboratório de conteúdo com análise da conta, geração de variações e experimentos
- Download autenticado de CSV
- Assistente de IA para perguntas sobre dados agregados da conta
- Apresentação com QR code para abrir o frontend no celular

O JWT é mantido em `sessionStorage` durante a sessão do navegador. O acesso às rotas protegidas é removido ao sair ou após uma resposta 401.

O Laboratório consome as análises, tendências, experimentos, variações e sincronização do Instagram fornecidos pela API Flask. O índice do Google Trends é relativo, e a interface mantém as taxas nulas como “—”. Resultados de experimentos são inseridos pelo analista; a aplicação não distribui audiência nem publica variantes. O navegador não solicita nem armazena chaves dos provedores. Conversões e ativações só podem ser atribuídas a uma publicação quando houver instrumentação autorizada dos eventos do app.
