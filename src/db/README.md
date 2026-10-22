## Arquivo .sql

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
