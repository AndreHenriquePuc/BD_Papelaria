# 4. Modelagem dos Processos de Negócio
O Gerenciamento de Processos de Negócio (BPM) não se restringe a uma ação pontual, mas constitui um ciclo contínuo de melhoria e eficiência. Deste modo, o presente trabalho abrange as etapas de **diagnóstico e arquitetura** (Seção 2) e o **redesenho da situação futura (TO-BE)** deste capítulo, estruturando a base necessária para a posterior **implementação do produto de software** nas próximas fases da disciplina.

---

## 4.1. Diagnóstico da Situação Atual (Modelo AS-IS Descritivo)
<p align="justify">Atualmente, o processo de realização de pedidos de impressão é realizado de forma predominantemente manual ou por meio de comunicação através das redes sociais. No primeiro caso, o cliente precisa se deslocar até o local, fazer o pedido diretamente com um atendente, que por sua vez, registra as anotações pertinentes no papel, calcula o valor total do serviço, recebe o pagamento e repassa as informações para o responsável pela execução da impressão.<br>
No segundo caso, o cliente entra em contato direto com o estabelecimento por meio das redes sociais, onde envia as informações necessárias, fazendo com que novamente o funcionário as anote no papel. Após a confirmação do pagamento, o pedido é repassado para o responsável.<br>
Em ambas as situações, caso exista algum parâmetro não identificado ou alguma dúvida em relação a impressão, a empresa entra em contato com o cliente para sanar as lacunas e retomar o processo. O processo então é finalizado com o cliente sendo notificado que o pedido ficou pronto, e o mesmo desloca-se até a loja para retirada.<br>
Esse processo apresenta como principais gargalos o registro manual das informações em papel, a possibilidade de erros ou perda de informações, a necessidade de comunicação adicional com o cliente em caso de dados incompletos e a dependência da atuação manual dos funcionários para o repasse e acompanhamento dos pedidos.
</p>

---

## 4.2. A Solução Proposta e Elementos da Notação BPMN (Modelo TO-BE)
O modelo TO-BE representa a melhoria do processo de pedidos de impressão e xerox, buscando reduzir a necessidade de atendimento manual e facilitar a comunicação entre o cliente e a papelaria. A solução proposta consiste em um sistema onde o cliente poderá enviar seu arquivo, informar as características da impressão e acompanhar o andamento do pedido.

Para representar o processo, serão utilizados os seguintes elementos da notação BPMN:

**Raias (Pools e Swimlanes):** separam as responsabilidades do Cliente, Sistema e Funcionário da Papelaria.

**Tarefas (Activities):** representam ações como enviar arquivo, configurar impressão, confirmar pedido, verificar pedido, realizar impressão e atualizar status.

**Portas Lógicas (Gateways):** representam decisões, como verificar se os dados do pedido estão completos e corretos antes de iniciar a impressão.

**Objetos de Dados (Data Objects):** representam informações utilizadas no processo, como arquivo enviado, dados do pedido e informações de pagamento.

**Eventos:** representam o início e o fim do processo, além de situações como o recebimento do pedido e a notificação de que a impressão está pronta.

---

## 4.3. Diagrama do Processo TO-BE dos Processos Propostos (Cenário Real)
Nesta seção, vocês deverão elaborar o fluxograma TO-BE na ferramenta BPMN — separando-o por Processo 1, Processo 2, etc. — e inserir a imagem do modelo correspondente.
Apresente uma breve descrição explicativa sobre o que o processo modelado representa. Dica: Os quadros e o detalhamento das atividades representados nestes fluxos serão extremamente úteis para a estruturação das tabelas de banco de dados e dos requisitos nas próximas etapas do Projeto da Solução.


### Processo 1 — [Pedido de Impressão]

![processo1](images/processo1.png)

**Descrição e Oportunidades de Melhoria:**

Processo utilizado para gerenciar solicitações de impressão e pedidos de uma papelaria, no qual os usuários podem enviar arquivos e preencher os parâmetros de impressão diretamente pelo sistema, sem precisar se deslocar ao local ou gerar dúvidas durante o procedimento. Dessa forma, a papelaria pode preparar pedidos já padronizados, imprimir documentos, atualizar o status dos pedidos e receber notificações, utilizando um sistema integrado com banco de dados para armazenar e consultar as informações, reduzindo o tempo gasto na realização dessas tarefas e facilitando o acompanhamento dos pedidos.


**Nome da atividade 1**

| **Campo**       | **Tipo**        | **Restrições**         | **Valor default** |
| --------------- | --------------- | ---------------------- | ----------------- |
| [Nome do campo] | [tipo de dados] |                        |                   |
| ***Exemplo:***  |                 |                        |                   |
| login           | Caixa de Texto  | formato de e-mail      |                   |
| senha           | Caixa de Texto  | mínimo de 8 caracteres |                   |

| **Comandos**         | **Destino**                   | **Tipo**            |
| -------------------- | ----------------------------- | ------------------- |
| [Nome do botão/link] | Atividade/processo de destino | (default/cancel/  ) |
| ***Exemplo:***       |                               |                     |
| entrar               | Fim do Processo 1             | default             |
| cadastrar            | Início do proceso de cadastro |                     |


**Nome da atividade 2**

| **Campo**       | **Tipo**        | **Restrições** | **Valor default** |
| --------------- | --------------- | -------------- | ----------------- |
| [Nome do campo] | [tipo de dados] |                |                   |
|                 |                 |                |                   |

| **Comandos**         | **Destino**                   | **Tipo**            |
| -------------------- | ----------------------------- | ------------------- |
| [Nome do botão/link] | Atividade/processo de destino | (default/cancel/  ) |
|                      |                               |                     |
---

### Processo 2 — [Gestão Interna]

![processo2](images/processo2.png)

Processo utilizado para auxiliar na gestão da papelaria de forma automatizada, no qual a proprietária pode acessar o sistema, consultar o banco de dados e verificar o histórico de pedidos ou relatório de vendas. Reduzindo o tempo gasto em verificações manuais e eliminando a necessidade de lidar com papéis para manter as informações.

**Nome da atividade 1**

| **Campo**       | **Tipo**        | **Restrições**         | **Valor default** |
| --------------- | --------------- | ---------------------- | ----------------- |
| [Nome do campo] | [tipo de dados] |                        |                   |
| ***Exemplo:***  |                 |                        |                   |
| login           | Caixa de Texto  | formato de e-mail      |                   |
| senha           | Caixa de Texto  | mínimo de 8 caracteres |                   |

| **Comandos**         | **Destino**                   | **Tipo**            |
| -------------------- | ----------------------------- | ------------------- |
| [Nome do botão/link] | Atividade/processo de destino | (default/cancel/  ) |
| ***Exemplo:***       |                               |                     |
| entrar               | Fim do Processo 1             | default             |
| cadastrar            | Início do proceso de cadastro |                     |


**Nome da atividade 2**

| **Campo**       | **Tipo**        | **Restrições** | **Valor default** |
| --------------- | --------------- | -------------- | ----------------- |
| [Nome do campo] | [tipo de dados] |                |                   |
|                 |                 |                |                   |

| **Comandos**         | **Destino**                   | **Tipo**            |
| -------------------- | ----------------------------- | ------------------- |
| [Nome do botão/link] | Atividade/processo de destino | (default/cancel/  ) |
|                      |                               |                     |



### Exemplos anteriores

[PROCESSO 1 - Nome do Processo](./processos/processo-1-nome-do-processo.md "Detalhamento do Processo 1.")

[PROCESSO 2 - Nome do Processo](./processos/processo-2-nome-do-processo.md "Detalhamento do Processo 2.")
