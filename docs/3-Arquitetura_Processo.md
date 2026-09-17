# 3. Contexto do Negócio e Arquitetura de Processos

Nesta etapa do trabalho, o objetivo é entender **o mundo real** antes de pensar em código ou telas de software. Aqui vocês vão documentar quem sofre com o problema atual, quais são as entradas e saídas do sistema de trabalho e como esse processo se encaixa na engrenagem da empresa.

---

## 3.1. Investigação e Fontes Ouvidas
Os problemas e gargalos do projeto **não podem ser inventados**. Eles precisam vir de conversas reais, observações ou cenários fundamentados.

* **O que preencher aqui:**
  * **Método:** Como vocês coletaram os dados? (Ex: Entrevista com gestores, observação do fluxo de atendimento, análise de planilhas antigas).
  * **Quem foi ouvido:** Cargos ou perfis consultados (Ex: *Gerente de Operações, Atendente de Portaria, Cliente final*).
  * **A grande dor descoberta:** Resuma em 1 ou 2 parágrafos o principal problema atual.
  * *Exemplo:* "Após conversar com a equipe de portaria, identificamos que o controle de visitantes é feito totalmente em papel. Isso gera filas na entrada, perda de dados de contato e dificulta a auditoria em caso de incidentes."

---

* **Método:** A coleta de dados foi realizada por meio de entrevista qualitativa combinada com observação da rotina do estabelecimento.  Possui alto fluxo de estudantes universitários atraídos pela proximidade física com o campus acadêmico. 

* **Quem foi ouvido:** Proprietária e gestora geral do estabelecimento. 

* **A grande dor descoberta:** A operação do estabelecimento carece de automação e integração digital, operando com processos integralmente manuais, físicos e em papel. O único ponto de contato tecnológico com o cliente ocorre pelo aplicativo WhatsApp pessoal da própria gestora, centralizando de forma desorganizada o recebimento manual de arquivos para impressão. Com o volume elevado de alunos em horários de pico entre as aulas, essa sobrecarga no canal pessoal pode gargalos no atendimento presencial, risco de perda de arquivos e lentidão operacional generalizada. 

---

## 3.2. Visão Geral do Processo (Entrada, Processo e Saída)
Antes de destrinchar a hierarquia, é importante entender os limites do processo mapeando o que entra (insumos, normas, recursos) e o que ele entrega como resultado (saída).

* **Exemplo prático baseado em processos reais:**
  * **Entrada:** Visitante, Normas de Segurança, Recursos Humanos e Materiais.
  * **Processo:** Controle de Acesso.
  * **Saída:** Visitante liberado, portando crachá de identificação e acompanhado conforme as normas.
    
  ![EXEMPLO de Ilustração de Processos da Gestão Patromonial](https://via.eng.br/wp-content/uploads/2021/09/entrada-processo-saida.jpg)
---

* **Entrada:** Cliente, arquivos para impressão, solicitação de produtos ou serviços, recursos materiais (papel, impressora etc) 

* **Processo:** atendimento e organizaçao de pedidos 

* **Saida:** Documentos impressos, produto entregue para a papelaria, registro e liberação do produto de estoque.

---

## 3.3. Arquitetura de Processos (Do Macro à Tarefa)
Para o projeto não ficar perdido, utilizamos a hierarquia de processos. Pensem nisso como um "zoom" que vai do panorama geral até a menor atividade, estruturando a decomposição do negócio:

Preencham os níveis abaixo com base no tema do grupo (exemplo inspirado em fluxos de segurança patrimonial):

1. **Macroprocesso:** O grande segmento da organização. *(Ex: Segurança Patrimonial)*
2. **Processos:** As divisões funcionais principais. *(Ex: Controle de Acesso / Serviço de Inteligência)*
3. **Subprocessos:** Os conjuntos de atividades agrupadas. *(Ex: Serviços de Portaria / Central de Monitoramento)*
4. **Atividades:** A execução específica dentro do subprocesso. *(Ex: Identificação do Visitante)*
5. **Tarefas:** A ação operacional detalhada que compõe a atividade (que virará a caixinha no BPMN). *(Ex: Recepcionar, identificar, checar autorização, cadastrar e fornecer crachá).*

   ![EXEMPLO de Ilustração de Hieraquia dos Processos da Gestão Patromonial](https://via.eng.br/wp-content/uploads/2021/09/etapas-do-processo-de-seguranca-e1632243738770.jpg)
---

![alt text](images/image.png)
---

## 3.3. Personas de Negócio e do Sistema

### O que é uma Persona?
Uma **persona** é um personagem semi-fictício, baseado em pesquisas e dados reais, que representa um participante do processo ou usuário do sistema. Ela deve refletir com exatidão a quantidade e os papéis reais existentes na organização estudada.

### Por que defini-la antes do desenvolvimento?
* **Foco no usuário:** Direciona o redesenho de fluxos e funções para resolver dores reais, eliminando achismos.
* **Otimização de recursos:** Evita o desperdício de tempo e esforço no desenvolvimento de funcionalidades desnecessárias.
* **Melhor experiência:** Facilita a criação de telas e interações mais simples e intuitivas.
* **Alinhamento da equipe:** Mantém todo o time ciente de quem realmente utilizará a solução.

---

### Os Dois Olhares da Disciplina
Para conectar o mundo de processos ao desenvolvimento de software, analisamos as personas sob duas perspectivas:

1. **Persona de Negócio:** O profissional que atua no dia a dia da empresa e sofre diretamente com os gargalos, lentidão e retrabalho do processo atual (*AS-IS*).
2. **Persona do Sistema:** O usuário final que vai interagir diretamente com as telas e funcionalidades da aplicação que vocês desenvolverão para apoiar o processo redesenhado (*TO-BE*).

---

### Exemplo de Preenchimento:

* **Persona 1: O Operacional / Solicitante**
  * **Nome e Perfil:** Carlos Eduardo, 34 anos — Porteiro / Atendente de Portaria.
  * **Papel na Organização:** Responsável pelo primeiro contato com visitantes e liberação manual de acessos.
  * **Dores no Processo Atual (AS-IS):** Perde muito tempo preenchendo fichas de papel, gerando filas na entrada e sofrendo com anotações ilegíveis.
  * **Expectativas no Sistema (TO-BE):** Uma interface rápida para consultar autorizações prévias e registrar a entrada de visitantes em poucos segundos.

* **Persona 2: A Gestão / Controle**
  * **Nome e Perfil:** Mariana Souza, 45 anos — Coordenadora de Segurança Patrimonial.
  * **Papel na Organização:** Responsável por auditar as entradas/saídas e reportar incidentes para a diretoria.
  * **Dores no Processo Atual (AS-IS):** Dificuldade para consolidar relatórios mensais e ausência de histórico confiável em caso de auditoria.
  * **Expectativas no Sistema (TO-BE):** Painel gerencial (*dashboard*) com relatórios de fluxo e alertas de permanência em tempo real.

---
* **Persona 1: O Operacional**
  * **Nome e Perfil:** Arthur Bernardo, 36 anos — Auxiliar de papelaria.
  * **Papel na Organização:** Responsável por receber os pedidos e fazer as impressões.
  * **Dores no Processo Atual (AS-IS):** Perde muito tempo procurando os pedidos no WhatsApp, se perde no meio das conversas, em caso de dúvidas na impressão, demora na resposta do usuário, cliente não especificou todos os parâmetros e perdas de informação.
  * **Expectativas no Sistema (TO-BE):** Uma interface na qual o pedido já chega pronto e com todos os parâmetros definidos, bastando apenas executar.

* **Persona 2: A Gestão**
  * **Nome e Perfil:** Camila Silva, 53 anos — Proprietária.
  * **Papel na Organização:** Responsável por fiscalizar, contabilizar e autorizar pedidos.
  * **Dores no Processo Atual (AS-IS):** Dificuldade para consolidar relatórios mensais e ausência de histórico de pedidos.
  * **Expectativas no Sistema (TO-BE):** Relatórios mensais e históricos de pedidos.

  
  **Persona 3: O Cliente / Solicitante**
  * **Nome e Perfil:** Adriana Lopes, 28 anos — Cliente da papelaria.
  * **Papel na Organização:** Responsável por solicitar os pedidos de impressão.
  * **Dores no Processo Atual (AS-IS):** Deslocamento até o local para fazer o pedido, envio de arquivos por redes sociais carecendo de todos os parâmetros necessários, ambiguidade nas informações passadas por WhatsApp. 
  * **Expectativas no Sistema (TO-BE):** Realizar pedidos em qualquer lugar e por qualquer dispositivo, impressão de TCCs, documentos, trabalhos acadêmicos, apostilas, encadernação, imagens, fotos, banners, etc.
  

