const form = document.getElementById('form-login');
const inputEmail = document.getElementById('email');
const inputSenha = document.getElementById('senha');
const erro = document.getElementById('erro');
const olho = document.querySelector('.olho');

// Mostrar / ocultar senha
olho.addEventListener('click', () => {
    inputSenha.type = inputSenha.type === 'password' ? 'text' : 'password';
});

// Login (a senha é conferida no servidor)
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usuario = inputEmail.value.trim().toLowerCase();
    const senha = inputSenha.value;

    try {
        const resposta = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usuario, senha })
        });

        if (resposta.ok) {
            const dados = await resposta.json();
            sessionStorage.setItem('adminToken', dados.token);
            window.location.href = '../Histórico - Papelaria/historico.html';
        } else {
            erro.textContent = 'E-mail ou senha incorretos. Tente novamente.';
            erro.hidden = false;
        }
    } catch (err) {
        erro.textContent = 'Não foi possível conectar ao servidor.';
        erro.hidden = false;
    }
});

// Esconde o erro ao digitar novamente
[inputEmail, inputSenha].forEach((el) =>
    el.addEventListener('input', () => (erro.hidden = true))
);