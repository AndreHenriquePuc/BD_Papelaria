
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

![Exemplo de Wireframe tela de Login referente ao RF 01](https://fga-eps-mds.github.io/2020.1-eSaudeUnB-Wiki/img/TelaLogin.png)

> ✏️ **[Atenção aluno: Insira os protótipos/wireframes das principais telas da aplicação abaixo. Aluno você deve apagar a Figura de Exemplo para evitar poluição visual da documentação.]**
> 
> *Lembre-se de informar qual Requisito Funcional corresponde a tela (wiereframe apresentada na documentação).*
> 


---

## 5.4. Modelo de Dados
O desenvolvimento da solução requer uma base de dados integrada que permita efetuar cadastros e controles associados aos processos mapeados. 

### 5.4.1. Modelo Entidade-Relacionamento (MER)
O Modelo ER representa graficamente como as entidades (objetos de negócio) se relacionam entre si na aplicação.

![Exemplo de Modelo ER](https://leonardofonseca.com.br/wp-content/uploads/2021/04/image.png?w=421)

> ✏️ **[Atenção aluno: Insira a imagem do Diagrama Entidade-Relacionamento (DER) integrado aqui. Aluno você deve apagar a Figura de Exemplo para evitar poluição visual da documentação]**
> 


### 5.4.2. Esquema Relacional
O Es5quema Relacional corresponde à representação estruturada dos dados em tabelas, especificando chaves primárias e estrangeiras.
![Exemplo de um modelo relacional](images/modeloRelacional.png "Exemplo de Modelo Relacional.")

> ✏️ **[Atenção aluno: Insira o diagrama ou a representação textual do Esquema Relacional aqui. Aluno você deve apagar a Figura de Exemplo para evitar poluição visual da documentação]**

### 5.4.3. Modelo Físico (Script SQL)
O script de criação das tabelas do banco de dados deve ser versionado no diretório `src/bd/` do repositório.

> ✏️ **[Atenção aluno: Insira o script SQL ou a referência do arquivo abaixo]**

```sql
-- Exemplo de Script SQL Base
CREATE TABLE Usuario (
    UsuId INT AUTO_INCREMENT PRIMARY KEY,
    UsuNome VARCHAR(100) NOT NULL,
    UsuEmail VARCHAR(100) UNIQUE NOT NULL
);






