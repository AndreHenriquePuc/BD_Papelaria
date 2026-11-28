// Usuário administrador (apenas para testes/protótipo)
const ADMIN = {
    email: 'admin',
    senha: 'admin1234'
};

const form = document.getElementById('form-login');
const inputEmail = document.getElementById('email');
const inputSenha = document.getElementById('senha');
const erro = document.getElementById('erro');
const olho = document.querySelector('.olho');

// Mostrar / ocultar senha
olho.addEventListener('click', () => {
    inputSenha.type = inputSenha.type === 'password' ? 'text' : 'password';
});

// Login
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = inputEmail.value.trim().toLowerCase();
    const senha = inputSenha.value;

    if (email === ADMIN.email && senha === ADMIN.senha) {
        sessionStorage.setItem('adminLogado', 'true');
        window.location.href = '../Histórico - Papelaria/historico.html';
    } else {
        erro.textContent = 'E-mail ou senha incorretos. Tente novamente.';
        erro.hidden = false;
    }
});

// Esconde o erro ao digitar novamente
[inputEmail, inputSenha].forEach((el) =>
    el.addEventListener('input', () => (erro.hidden = true))
);
