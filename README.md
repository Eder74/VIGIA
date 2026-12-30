# VIGIA — Central de monitoramento

Central de Controle e Prevenção da Loja do Mecânico. *Lugar de quem faz.*

Uma página só (`index.html`) com a central e os módulos. A navegação entre módulos troca a tela no mesmo lugar, sem abrir nova aba, e funciona no GitHub Pages.

| Módulo | O que faz |
| --- | --- |
| B.O. online | Etapa 1 pela loja (furto com loja aberta) e etapa 2 pelo monitoramento (B.O. pelo Jurídico e ajuste de estoque) |
| Radar por filial | Mapa de calor com os indicadores de todos os módulos por loja e cruzamento de dois indicadores |
| Disparos de alarmes | Relatórios da central (Análise e Estatística de Ocorrências), procedimentos, tempo de restauração, zonas e vínculo central ↔ filial |
| Patrimônio | DVRs, câmeras e zonas por filial, ficha resumida com triagem e pendências (chamados abertos) |
| Registros de Ocorrências | Processos loja (com e-mail), furtos evitados e chamados de manutenção ou instalação de câmera e de alarme |
| Serviços de preservação | Registro das solicitações abertas no Zeev e das 6 etapas do fluxo (análise, prestadora, execução, faturamento), com multa de cancelamento calculada e alertas do procedimento |
| Contatos de lojas | Gerente, supervisor e líder multicanal por loja (telefone e e-mail), trajetória, tempo na loja, rotatividade e plano de carreira; alimenta os destinatários dos e-mails |
| Análise de chamados | Exportação de solicitações do sistema interno: volume, tempo e o que está em andamento |
| Usuários | Liberação de acesso igual ao S.E.N.N.A.: pedidos pendentes, aprovar, bloquear, papel e filial de cada pessoa, mais a cópia de segurança dos dados |
| Acessos | Contador de uso (só Moderador): acessos por módulo e por pessoa, quem não usou, dias e horários de pico |

## Estrutura

```
index.html          central (estrutura da página)
css/vigia.css       identidade visual (Laranja #FE5000, Azul #001A72)
js/config.js        configuração: modo (firebase ou local), domínio do e-mail e chaves web do Firebase
js/runtime.js       login (e-mail e senha), liberação, contador de acessos e camada de dados
js/vigia.js         central e todos os módulos
firestore.rules     regras de acesso por perfil
storage.rules       regras das imagens
```

## 1. Testar sem configurar nada

Com `backend: 'local'` em `js/config.js`, abra o `index.html` no navegador. Você entra como Moderador sem login e os dados ficam **só naquele navegador**: outra pessoa, outro computador ou uma limpeza do navegador não veem esses dados. Serve para conferir as telas, nunca para a equipe usar.

## 2. Publicar no GitHub Pages

1. Suba todos os arquivos desta pasta no repositório.
2. Em **Settings › Pages**, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. O endereço fica `https://<usuario>.github.io/<repositorio>/`.

Num repositório público o código fica visível, mas os dados não: ficam no Firebase, protegidos por login e pelas regras.

## 3. Ligar a base real (Firebase, projeto próprio do VIGIA)

1. Crie um projeto novo em <https://console.firebase.google.com> (separado do S.E.N.N.A.).
2. **Authentication › Sign-in method**: ative **E-mail/senha**. Em *Settings › Authorized domains*, adicione `eder74.github.io`.
3. **Firestore Database**: crie em modo de produção. Na aba **Regras**, cole o conteúdo de `firestore.rules` e publique.
4. **Storage**: crie o bucket e cole `storage.rules` na aba **Regras**. Se o console pedir, autorize o Storage a ler o Firestore.
5. Em **Configurações do projeto › Seus apps**, crie um *App da Web* e copie os valores para o bloco `firebase` do `js/config.js`. Deixe `backend: 'firebase'`.
6. Suba as alterações no GitHub.

### Primeiro Moderador

1. Abra o VIGIA, clique em **Solicitar acesso** e cadastre-se com o seu e-mail corporativo. Vai aparecer "Aguardando liberação".
2. No console do Firebase, abra **Firestore › usuarios ›** o documento com o seu e-mail e altere: `status` = `aprovado` e `papel` = `moderador`. Se o seu cadastro é da versão anterior, esses dois campos ainda não existem: adicione os dois, tipo *string*.
3. A página do VIGIA abre sozinha. Daqui para frente, os acessos são liberados em **Usuários**, dentro do VIGIA.

## 4. Levar os dados que já existem

Abra o VIGIA **no mesmo navegador e computador em que os dados foram preenchidos** (no modo local é lá que eles estão), entre em **Perfis de acesso › Cópia de segurança dos dados › Exportar cópia**. Depois, já com o Firebase ligado e entrando como Moderador, use **Usuários › Restaurar cópia** com esse arquivo.

A cópia não leva os dados pessoais dos solicitantes do B.O. online. **Nunca suba o arquivo da cópia para o GitHub** (o `.gitignore` já bloqueia o nome padrão).

## Acesso (igual ao S.E.N.N.A.)

- **Solicitar acesso**: nome, e-mail corporativo e uma senha criada pela própria pessoa (mínimo 8 caracteres). O pedido entra como **pendente**, papel **Lojas**.
- **Usuários** (Moderador): aprova, recusa, bloqueia ou desbloqueia, escolhe o papel e, para Lojas, a filial. Bloquear ou trocar o papel vale na hora, mesmo com a página aberta.
- **Esqueci a senha**: o Firebase manda o link para criar uma nova. Ninguém, nem o Moderador, vê ou grava senha.
- **Manter conectado por 30 dias** ou só nesta sessão (para computador compartilhado de loja).
- **Acessos**: cada abertura de módulo conta 1 vez a cada 5 minutos; ficar 1 minuto com a tela à vista conta como uso.

| Papel | Acesso |
| --- | --- |
| Moderador | Tudo, inclusive Usuários, Acessos e a cópia de segurança |
| Vigia | Todos os módulos, registra e atualiza dados; não vê Usuários nem Acessos |
| Sentinela | Só visualiza os módulos |
| Lojas | B.O. online da própria filial (abre já na loja e acompanha só os B.O.s dela) e os cartões das lojas. Sem filial definida, vê só o que ela mesma enviou |

## Segurança

- Não coloque senhas em nenhum arquivo do repositório.
- Os relatórios de chamados e de alarmes não guardam e-mails, só nomes.
- Os dados pessoais do B.O. online só são lidos pela retaguarda e por quem enviou.
- As regras do Firebase repetem os papéis: mesmo alguém mexendo no código da página, o Firestore só entrega o que o papel permite.
