# VIGIA — Central de monitoramento

Central de Controle e Prevenção da Loja do Mecânico. *Lugar de quem faz.*

Uma página só (`index.html`) com a central e os módulos. A navegação entre módulos troca a tela no mesmo lugar, sem abrir nova aba, e funciona no GitHub Pages.

| Módulo | O que faz |
| --- | --- |
| B.O. online | Etapa 1 pela loja (furto com loja aberta) e etapa 2 pelo monitoramento (B.O. pelo Jurídico e ajuste de estoque) |
| Radar por filial (Pit Stop) | Uma linha por loja com os indicadores de todos os módulos |
| Disparos de alarmes | Relatórios da central (Análise e Estatística de Ocorrências), procedimentos, tempo de restauração, zonas e vínculo central ↔ filial |
| Patrimônio | DVRs, câmeras e zonas por filial, ficha resumida com triagem e pendências (chamados abertos) |
| Registros de Ocorrências | Processos loja (com e-mail), furtos evitados e chamados de manutenção ou instalação de câmera e de alarme |
| Análise de chamados | Exportação de solicitações do sistema interno: volume, tempo e o que está em andamento |
| Perfis de acesso | Moderador, Vigia, Sentinela e Lojas, mais a cópia de segurança dos dados |

## Estrutura

```
index.html          central (estrutura da página)
css/vigia.css       identidade visual (Laranja #FE5000, Azul #001A72)
js/config.js        configuração Firebase, UID do Moderador e dados do app Web
js/runtime.js       autenticação por e-mail/senha e camada Firebase
js/vigia.js         central e todos os módulos
firestore.rules     regras de acesso por perfil
storage.rules       regras das imagens
```

## 1. Testar sem configurar nada

Com `backend: 'local'` em `js/config.js`, abra o `index.html` no navegador ou publique no GitHub Pages. Você entra como Moderador e os dados ficam só naquele navegador. Serve para conferir as telas, não para a equipe usar.

## 2. Publicar no GitHub Pages

1. Crie um repositório (de preferência **privado**) e suba todos os arquivos desta pasta.
2. Em **Settings › Pages**, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. O endereço fica `https://<usuario>.github.io/<repositorio>/`.

Repositório privado com Pages exige plano pago do GitHub; num repositório público o código fica visível, mas os dados não, porque ficam no Firebase protegidos por login.

## 3. Ligar a base real (Firebase)

1. Crie um projeto em <https://console.firebase.google.com>.
2. **Authentication › Método de login**: ative **E-mail/senha**. Em *Configurações › Domínios autorizados*, adicione `eder74.github.io`.
3. **Firestore Database**: crie em modo de produção. Na aba **Regras**, cole o conteúdo de `firestore.rules`, trocando o e-mail do dono.
4. **Storage**: crie o bucket e cole `storage.rules` na aba **Regras**.
5. Em **Configurações do projeto › Seus apps**, crie um *App da Web* e copie a configuração para o bloco `firebase` do `js/config.js`.
6. No `js/config.js`, troque `backend` para `'firebase'` e coloque o seu e-mail em `donos` (o mesmo das regras).
7. Crie manualmente as contas dos colaboradores em *Authentication › Usuários › Adicionar usuário*. Não há cadastro público no VIGIA. Cada usuário entra uma vez e o Moderador atribui o perfil em **Perfis de acesso**.

## 4. Levar os dados que já existem

No VIGIA atual, entre como Moderador, abra **Perfis de acesso › Cópia de segurança dos dados › Exportar cópia**. No VIGIA do GitHub, já com o Firebase ligado, use **Restaurar cópia** com esse arquivo.

A cópia não leva os dados pessoais dos solicitantes do B.O. online. **Nunca suba o arquivo da cópia para o GitHub** (o `.gitignore` já bloqueia o nome padrão).

## Perfis

| Perfil | Acesso |
| --- | --- |
| Moderador | Tudo, inclusive Perfis de acesso e listas (processos verificados, e-mails das lojas) |
| Vigia | Todos os módulos, registra e atualiza dados; não vê Perfis de acesso |
| Sentinela | Só visualiza os módulos |
| Lojas | B.O. online, etapa 1 |

Quem entra sem perfil atribuído é tratado como **Lojas**.

## Segurança

- Não coloque senhas em nenhum arquivo do repositório.
- Os relatórios de chamados e de alarmes não guardam e-mails, só nomes.
- Os dados pessoais do B.O. online só são lidos pelo time de monitoramento e por quem enviou.


## Observações desta versão de integração

- O login é por e-mail e senha; não há cadastro público.
- Contas de colaboradores são criadas manualmente no Firebase Authentication pelo administrador.
- O diretório de busca guarda apenas UID e nome; e-mail fica no documento privado `usuarios/{uid}`.
- A recuperação de senha é iniciada pela tela de login.
- `apiKey` em `js/config.js` deve ser copiada do app Web do Firebase. Nunca publique senha, service account ou chave privada.
