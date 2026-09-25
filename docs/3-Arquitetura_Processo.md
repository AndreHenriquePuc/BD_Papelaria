# 3. Contexto do Negócio e Arquitetura de Processos

Nesta etapa do trabalho, o objetivo é entender **o mundo real** antes de pensar em código ou telas de software. Aqui vocês vão documentar quem sofre com o problema atual, quais são as entradas e saídas do sistema de trabalho e como esse processo se encaixa na engrenagem da empresa.

---

## 3.1. Investigação e Fontes Ouvidas


* **Método:** A coleta de dados foi realizada por meio de entrevista qualitativa combinada com observação da rotina do estabelecimento.  Possui alto fluxo de estudantes universitários atraídos pela proximidade física com o campus acadêmico. 

* **Quem foi ouvido:** Proprietária e gestora geral do estabelecimento. 

* **A grande dor descoberta:** A operação do estabelecimento carece de automação e integração digital, operando com processos integralmente manuais, físicos e em papel. O único ponto de contato tecnológico com o cliente ocorre pelo aplicativo WhatsApp pessoal da própria gestora, centralizando de forma desorganizada o recebimento manual de arquivos para impressão. Com o volume elevado de alunos em horários de pico entre as aulas, essa sobrecarga no canal pessoal pode gargalos no atendimento presencial, risco de perda de arquivos e lentidão operacional generalizada. 

---

## 3.2. Visão Geral do Processo (Entrada, Processo e Saída)

![processo](images/processo.jpeg)

* **Entrada:** Cliente, arquivos para impressão, solicitação de produtos ou serviços, recursos materiais (papel, impressora etc) 

* **Processo:** atendimento e organizaçao de pedidos 

* **Saida:** Documentos impressos, produto entregue para a papelaria, registro e liberação do produto de estoque.

---

## 3.3. Arquitetura de Processos (Do Macro à Tarefa)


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
  

