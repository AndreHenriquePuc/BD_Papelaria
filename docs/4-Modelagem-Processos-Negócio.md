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

**Enviar arquivo**

| **Campo**       | **Tipo**                    | **Restrições**                                                        | **Valor default** |
| --------------- | --------------------------- | --------------------------------------------------------------------- | ----------------- |
| arquivo         | Seletor de arquivo (upload) | formatos PDF, DOC, DOCX, JPG ou PNG; tamanho máximo de 20 MB; obrigatório |                   |
| nome do cliente | Caixa de Texto              | obrigatório                                                           |                   |
| telefone        | Caixa de Texto              | formato (00) 00000-0000; obrigatório                                  |                   |

| **Comandos** | **Destino**          | **Tipo** |
| ------------ | -------------------- | -------- |
| enviar       | Configurar impressão | default  |
| cancelar     | Fim do Processo 1    | cancel   |

**Configurar impressão**

| **Campo**            | **Tipo**                | **Restrições**                                  | **Valor default** |
| -------------------- | ----------------------- | ----------------------------------------------- | ----------------- |
| tipo de impressão    | Seleção única (rádio)   | preto e branco ou colorida; obrigatório         | Preto e branco    |
| tamanho do papel     | Caixa de Seleção        | A4, A3 ou Ofício; obrigatório                   | A4                |
| tipo de papel        | Caixa de Seleção        | sulfite, fotográfico ou couchê                  | Sulfite           |
| quantidade de cópias | Caixa de Texto numérica | número inteiro maior que 0; obrigatório         | 1                 |
| frente e verso       | Caixa de marcação       |                                                 | Desmarcado        |
| intervalo de páginas | Caixa de Texto          | formato "1-5" ou "todas"                        | Todas             |
| observações          | Área de Texto           | máximo de 300 caracteres                        |                   |

| **Comandos** | **Destino**       | **Tipo** |
| ------------ | ----------------- | -------- |
| continuar    | Confirmar pedido  | default  |
| voltar       | Enviar arquivo    |          |
| cancelar     | Fim do Processo 1 | cancel   |

**Confirmar pedido**

| **Campo**                | **Tipo**                    | **Restrições**                                          | **Valor default** |
| ------------------------ | --------------------------- | ------------------------------------------------------- | ----------------- |
| resumo do pedido         | Texto somente leitura       | exibe arquivo, parâmetros de impressão e valor total    |                   |
| valor total              | Texto somente leitura       | calculado automaticamente pelo sistema                  |                   |
| forma de pagamento       | Seleção única (rádio)       | Pix, cartão ou dinheiro na retirada; obrigatório        | Pix               |
| comprovante de pagamento | Seletor de arquivo (upload) | obrigatório se a forma for Pix; PDF, JPG ou PNG         |                   |

| **Comandos**         | **Destino**            | **Tipo** |
| -------------------- | ---------------------- | -------- |
| confirmar pedido     | Verificar pedido       | default  |
| editar configurações | Configurar impressão   |          |
| cancelar             | Fim do Processo 1      | cancel   |

**Verificar pedido** *(Funcionário)*

| **Campo**                   | **Tipo**              | **Restrições**                                                | **Valor default** |
| --------------------------- | --------------------- | ------------------------------------------------------------- | ----------------- |
| dados do pedido             | Texto somente leitura | exibe arquivo e parâmetros informados                         |                   |
| pagamento confirmado        | Caixa de marcação     | obrigatório marcar para aprovar                               | Desmarcado        |
| dados completos e corretos? | Seleção única (rádio) | Sim ou Não                                                    |                   |
| motivo da pendência         | Área de Texto         | obrigatório se a resposta for "Não"; máximo de 300 caracteres |                   |

| **Comandos**       | **Destino**                                 | **Tipo** |
| ------------------ | ------------------------------------------- | -------- |
| aprovar            | Realizar impressão                          | default  |
| solicitar correção | Configurar impressão (cliente é notificado) |          |
| recusar pedido     | Fim do Processo 1                           | cancel   |

**Realizar impressão** *(Funcionário)*

| **Campo**                | **Tipo**              | **Restrições**                              | **Valor default** |
| ------------------------ | --------------------- | ------------------------------------------- | ----------------- |
| número do pedido         | Texto somente leitura | gerado pelo sistema                         |                   |
| status da impressão      | Caixa de Seleção      | Em andamento, Concluída ou Com problema     | Em andamento      |
| observações da impressão | Área de Texto         | máximo de 300 caracteres                    |                   |

| **Comandos**       | **Destino**       | **Tipo** |
| ------------------ | ----------------- | -------- |
| concluir impressão | Atualizar status  | default  |
| relatar problema   | Verificar pedido  |          |

**Atualizar status**

| **Campo**        | **Tipo**          | **Restrições**                                                              | **Valor default**    |
| ---------------- | ----------------- | --------------------------------------------------------------------------- | -------------------- |
| status do pedido | Caixa de Seleção  | Recebido, Em produção, Pronto para retirada ou Retirado; obrigatório        | Pronto para retirada |
| notificar cliente | Caixa de marcação |                                                                             | Marcado              |

| **Comandos** | **Destino**                                                        | **Tipo** |
| ------------ | ------------------------------------------------------------------ | -------- |
| salvar       | Fim do Processo 1 (cliente recebe a notificação de pedido pronto)  | default  |
| cancelar     | Realizar impressão                                                 | cancel   |

---

### Processo 2 — [Gestão Interna]

![processo2](images/processo2.png)

Processo utilizado para auxiliar na gestão da papelaria de forma automatizada, no qual a proprietária pode acessar o sistema, consultar o banco de dados e verificar o histórico de pedidos ou relatório de vendas. Reduzindo o tempo gasto em verificações manuais e eliminando a necessidade de lidar com papéis para manter as informações.

**Acessar o sistema**

| **Campo** | **Tipo**                   | **Restrições**                        | **Valor default** |
| --------- | -------------------------- | ------------------------------------- | ----------------- |
| login     | Caixa de Texto             | formato de e-mail; obrigatório        |                   |
| senha     | Caixa de Texto (mascarada) | mínimo de 8 caracteres; obrigatório   |                   |

| **Comandos**    | **Destino**                                | **Tipo** |
| --------------- | ------------------------------------------ | -------- |
| entrar          | Consultar histórico de pedidos             | default  |
| esqueci a senha | Início do processo de recuperação de senha |          |

**Consultar histórico de pedidos**

| **Campo**                      | **Tipo**               | **Restrições**                                      | **Valor default** |
| ------------------------------ | ---------------------- | --------------------------------------------------- | ----------------- |
| período (data inicial e final) | Seletor de data        | data inicial não pode ser maior que a final         | Últimos 30 dias   |
| status do pedido               | Caixa de Seleção       | Todos, Recebido, Em produção, Pronto ou Retirado    | Todos             |
| cliente                        | Caixa de Texto         | busca por nome ou telefone                          |                   |
| lista de pedidos               | Tabela somente leitura | exibe número, cliente, data, valor e status         |                   |

| **Comandos**              | **Destino**                                       | **Tipo** |
| ------------------------- | ------------------------------------------------- | -------- |
| filtrar                   | Consultar histórico de pedidos (atualiza a lista) | default  |
| ver detalhes              | Detalhes do pedido selecionado                    |          |
| gerar relatório de vendas | Gerar relatório de vendas                         |          |
| sair                      | Fim do Processo 2                                 | cancel   |

**Gerar relatório de vendas**

| **Campo**                      | **Tipo**              | **Restrições**                                            | **Valor default** |
| ------------------------------ | --------------------- | --------------------------------------------------------- | ----------------- |
| período (data inicial e final) | Seletor de data       | obrigatório; data inicial não pode ser maior que a final  | Mês atual         |
| tipo de relatório              | Caixa de Seleção      | Diário, Semanal ou Mensal                                 | Mensal            |
| formato de exportação          | Seleção única (rádio) | Tela, PDF ou Excel                                        | Tela              |
| total de pedidos / faturamento | Texto somente leitura | calculado automaticamente a partir do banco de dados      |                   |

| **Comandos** | **Destino**                    | **Tipo** |
| ------------ | ------------------------------ | -------- |
| gerar        | Exibir/exportar relatório      | default  |
| voltar       | Consultar histórico de pedidos |          |
| sair         | Fim do Processo 2              | cancel   |


### Exemplos anteriores

[PROCESSO 1 - Nome do Processo](./processos/processo-1-nome-do-processo.md "Detalhamento do Processo 1.")

[PROCESSO 2 - Nome do Processo](./processos/processo-2-nome-do-processo.md "Detalhamento do Processo 2.")
