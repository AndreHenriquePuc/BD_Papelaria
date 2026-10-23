
# 5. Arquitetura e Projeto da Solução

<span style="color:red">Pré-requisitos: <a href="04-Modelagem do Processo de Negocio.md"> Modelagem do Processo de Negocio</a></span>

Nesta etapa, a equipe traduzirá os processos e requisitos mapeados anteriormente em uma arquitetura de software funcional, definindo o ecossistema tecnológico, a interface com o usuário, o modelo de dados e a infraestrutura do projeto.

---

## 5.1. Tecnologias Utilizadas
Descreva o ecossistema tecnológico adotado pela equipe para implementar a solução (linguagens, frameworks, bibliotecas, SGBD, ferramentas de versionamento e IDEs). 


| Dimensão | Tecnologia / Ferramenta |
| :--- | :--- |
| **SGBD** | MySQL / PostgreSQL |
| **Front-end** | HTML, CSS, JavaScript (ou Framework escolhido) |
| **Back-end** | Java Spring Boot / Node.js / Python |
| **Deploy / Hospedagem** | GitHub Pages / Render / Vercel |
| **Gerenciamento de Projeto** | GitHub Projects (Sprints) |

---

## 5.2. Arquitetura da Solução
A arquitetura da solução descreve a organização estrutural do sistema, detalhando os módulos, componentes e a forma como eles se comunicam com base nas tecnologias escolhidas.

![Exemplo de um modelo de arquitetura do Site](https://miro.medium.com/v2/resize:fit:1400/1*WjQdDCRWq609T-krfFL6gA.png)

> 💡 **Inspiração e Alinhamento Esperado:** 
> O diagrama de arquitetura apresentado abaixo serve como principal referência e modelo inspirador para o desenvolvimento do projeto de vocês. **O motivo é estratégico:** este modelo está estruturalmente muito próximo do que a docência da disciplina espera e avalia. Ele contempla de forma clara a integração entre as camadas, a descrição do banco de dados utilizado, as ferramentas de suporte, as linguagens de programação e a infraestrutura envolvida. 


> ✏️ **[Atenção aluno: Utilize a estrutura da figura abaixo como inspiração para desenhar a arquitetura da sua equipe, apague a imagem de exemplo para manter a documentação limpa e discorra textualmente sobre ela]**
> 


---

## 5.2.1 Requisitos do Software

**Tabela 1 – Requisitos Funcionais do Sistema**

| ID   | Descrição do requisito                                                        | Prioridade |
|------|-------------------------------------------------------------------------------|------------|
| RF01 | O sistema deve permitir que o usuário faça múltiplos pedidos de impressão.   | Alta       |
| RF02 | O sistema deve permitir que o proprietário acesse o histórico de pedidos.    | Média      |
| RF03 | O sistema deve enviar um e-mail de confirmação de pedido para o usuário.     | Alta       |
| RF04 | O sistema deve enviar um e-mail com o pedido feito para o proprietário.      | Alta       |
| RF05 | O sistema deve gerar um QR Code para o usuário realizar o pagamento.         | Alta       |
| RF06 | O sistema deve permitir a pré-visualização da impressão.                     | Alta       |
| RF07 | O sistema deve permitir que o usuário avalie o pedido.                       | Baixa      |


**Tabela 2 – Requisitos Não Funcionais do Sistema**

| ID    | Descrição do requisito                                                                                     | Prioridade |
|-------|------------------------------------------------------------------------------------------------------------|------------|
| RNF01 | O sistema deve oferecer suporte a diferentes dispositivos.                                                  | Alta       |
| RNF02 | O sistema deve garantir a segurança dos dados dos usuários.                                                 | Alta       |
| RNF03 | O sistema deve registrar as compras dos usuários.                                                           | Média      |
| RNF04 | O sistema deve ser compatível com os principais navegadores web.                                           | Alta       |
| RNF05 | O sistema deve validar os arquivos enviados para impressão, verificando os formatos permitidos.             | Alta       |
| RNF06 | O sistema deve apresentar mensagens de erro claras e compreensíveis.                                        | Alta       |
| RNF07 | O sistema deve limitar o tamanho dos arquivos enviados para impressão conforme o limite definido pela aplicação. | Baixa  |



## 5.3. Wireframes (Esquemáticas de Tela)
Os wireframes estruturam o layout, a disposição dos elementos e a experiência de uso (*User Experience*), definindo de forma esquemática a interface visual antes de iniciar a codificação. Eles devem refletir as interações necessárias para atender às Histórias de Usuário e aos Requisitos Funcionais, materializando graficamente o fluxo que a persona executará no sistema.

<img width="1074" height="817" alt="image" src="https://github.com/user-attachments/assets/fa32f3c1-f66b-42c2-8ea5-39b4f0944fe2" />
<img width="1071" height="818" alt="image" src="https://github.com/user-attachments/assets/90a444d4-2200-471a-a81b-d959b9a57d60" />
<img width="918" height="879" alt="image" src="https://github.com/user-attachments/assets/787d2769-331a-42e9-97b8-5624bdc3cff6" />
<img width="1187" height="829" alt="image" src="https://github.com/user-attachments/assets/d759bbce-97ca-4f7a-9e4b-50a7bce7c290" />
<img width="1069" height="864" alt="image" src="https://github.com/user-attachments/assets/b6262c0d-c51b-4f1e-a814-db3c8a532442" />

Link do FIGMA: https://www.figma.com/design/gakE93TTrJ2GdldCxDVK98/Projeto-Papelada?node-id=0-1&t=P6pFCou7Rizte5tP-1

> ✏️ **[Atenção aluno: Insira os protótipos/wireframes das principais telas da aplicação abaixo. Aluno você deve apagar a Figura de Exemplo para evitar poluição visual da documentação.]**
> 
> *Lembre-se de informar qual Requisito Funcional corresponde a tela (wiereframe apresentada na documentação).*
> 


---

## 5.4. Modelo de Dados
O desenvolvimento da solução requer uma base de dados integrada que permita efetuar cadastros e controles associados aos processos mapeados. 

### 5.4.1. Modelo Entidade-Relacionamento (MER)
O Modelo ER representa graficamente como as entidades (objetos de negócio) se relacionam entre si na aplicação.

![modeloConceitual](images/conceitual.png)



### 5.4.2. Esquema Relacional
O Esquema Relacional corresponde à representação estruturada dos dados em tabelas, especificando chaves primárias e estrangeiras.

![modeloRelacional](images/logico.png)



### 5.4.3. Modelo Físico (Script SQL)
O script de criação das tabelas do banco de dados deve ser versionado no diretório `src/bd/` do repositório.


```sql
CREATE DATABASE Papelaria;
USE Papelaria;

CREATE TABLE Papelaria (
    CNPJ VARCHAR(18) PRIMARY KEY,
    Nome VARCHAR(100),
    logradouro VARCHAR(100),
    bairro VARCHAR(60),
    cidade VARCHAR(60),
    estado CHAR(2),
    numero INTEGER,
    Telefone VARCHAR(20)
);

CREATE TABLE Funcionario (
    Id_Funcionario INTEGER PRIMARY KEY,
    CPF VARCHAR(14),
    Cargo VARCHAR(50),
    nome VARCHAR(100),
    fk_Papelaria_CNPJ VARCHAR(18)
);

CREATE TABLE Cliente (
    cod_cliente INTEGER PRIMARY KEY,
    CPF VARCHAR(14),
    nome VARCHAR(100),
    logradouro VARCHAR(100),
    bairro VARCHAR(60),
    cidade VARCHAR(60),
    numero INTEGER,
    estado CHAR(2)
);

CREATE TABLE Pedido (
    cod_pedido INTEGER PRIMARY KEY,
    data_hora DATETIME,
    status_pagamento VARCHAR(30),
    valor_total DECIMAL(10,2),
    descricao VARCHAR(255),
    fk_Papelaria_CNPJ VARCHAR(18),
    fk_Cliente_cod_cliente INTEGER
);

CREATE TABLE Telefone (
    Telefone VARCHAR(20),
    fk_Cliente_cod_cliente INTEGER,
    PRIMARY KEY (Telefone, fk_Cliente_cod_cliente)
);

CREATE TABLE Entrega (
    cod_entrega INTEGER PRIMARY KEY,
    data_hora DATETIME,
    recebido_por VARCHAR(100),
    fk_Pedido_cod_pedido INTEGER
);

CREATE TABLE Avaliacao (
    cod_avaliacao INTEGER PRIMARY KEY,
    nota INTEGER,
    comentario VARCHAR(255),
    fk_Pedido_cod_pedido INTEGER
);

CREATE TABLE Catalogo_Servico (
    Id_Servico INTEGER PRIMARY KEY,
    nome VARCHAR(100),
    descricao VARCHAR(255)
);

CREATE TABLE Categoria_Servico (
    id_categoria INTEGER PRIMARY KEY,
    descricao VARCHAR(255),
    nome_categoria VARCHAR(100)
);

CREATE TABLE Item_Pedido (
    cod_item INTEGER PRIMARY KEY,
    quantidade INTEGER,
    preco_unitario DECIMAL(10,2),
    fk_Pedido_cod_pedido INTEGER,
    fk_Catalogo_Servico_Id_Servico INTEGER
);

CREATE TABLE Classifica (
    fk_Categoria_Servico_id_categoria INTEGER,
    fk_Catalogo_Servico_Id_Servico INTEGER,
    PRIMARY KEY (fk_Categoria_Servico_id_categoria, fk_Catalogo_Servico_Id_Servico)
);

ALTER TABLE Funcionario ADD CONSTRAINT FK_Funcionario_Papelaria
    FOREIGN KEY (fk_Papelaria_CNPJ)
    REFERENCES Papelaria (CNPJ);

ALTER TABLE Pedido ADD CONSTRAINT FK_Pedido_Papelaria
    FOREIGN KEY (fk_Papelaria_CNPJ)
    REFERENCES Papelaria (CNPJ);

ALTER TABLE Pedido ADD CONSTRAINT FK_Pedido_Cliente
    FOREIGN KEY (fk_Cliente_cod_cliente)
    REFERENCES Cliente (cod_cliente);

ALTER TABLE Telefone ADD CONSTRAINT FK_Telefone_Cliente
    FOREIGN KEY (fk_Cliente_cod_cliente)
    REFERENCES Cliente (cod_cliente);

ALTER TABLE Entrega ADD CONSTRAINT FK_Entrega_Pedido
    FOREIGN KEY (fk_Pedido_cod_pedido)
    REFERENCES Pedido (cod_pedido);

ALTER TABLE Avaliacao ADD CONSTRAINT FK_Avaliacao_Pedido
    FOREIGN KEY (fk_Pedido_cod_pedido)
    REFERENCES Pedido (cod_pedido);

ALTER TABLE Item_Pedido ADD CONSTRAINT FK_Item_Pedido_Pedido
    FOREIGN KEY (fk_Pedido_cod_pedido)
    REFERENCES Pedido (cod_pedido);

ALTER TABLE Item_Pedido ADD CONSTRAINT FK_Item_Pedido_Servico
    FOREIGN KEY (fk_Catalogo_Servico_Id_Servico)
    REFERENCES Catalogo_Servico (Id_Servico);

ALTER TABLE Classifica ADD CONSTRAINT FK_Classifica_Categoria
    FOREIGN KEY (fk_Categoria_Servico_id_categoria)
    REFERENCES Categoria_Servico (id_categoria);

ALTER TABLE Classifica ADD CONSTRAINT FK_Classifica_Servico
    FOREIGN KEY (fk_Catalogo_Servico_Id_Servico)
    REFERENCES Catalogo_Servico (Id_Servico);






