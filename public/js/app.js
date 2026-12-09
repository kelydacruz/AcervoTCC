const botaoMenu = document.querySelector('.menu-botao');
const menu = document.querySelector('.menu');

function fecharMenu() {
    if (!menu || !botaoMenu) return;
    menu.classList.remove('aberto');
    botaoMenu.setAttribute('aria-expanded', 'false');
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
}

botaoMenu?.addEventListener('click', () => {
    const menuAberto = menu.classList.toggle('aberto');
    botaoMenu.setAttribute('aria-expanded', String(menuAberto));
    botaoMenu.setAttribute('aria-label', menuAberto ? 'Fechar menu' : 'Abrir menu');
});

menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', fecharMenu));

document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu?.classList.contains('aberto')) {
        fecharMenu();
        botaoMenu.focus();
    }
});

document.addEventListener('click', (evento) => {
    if (menu && !menu.contains(evento.target) && !botaoMenu?.contains(evento.target)) fecharMenu();
});

document.querySelectorAll('form[data-confirm]').forEach((formulario) => {
    formulario.addEventListener('submit', (evento) => {
        const mensagem = formulario.dataset.confirm || 'Deseja continuar?';
        if (!window.confirm(mensagem)) evento.preventDefault();
    });
});

document.querySelectorAll('.copiar-link').forEach((botao) => {
    botao.addEventListener('click', async () => {
        const textoOriginal = botao.textContent;

        try {
            await navigator.clipboard.writeText(window.location.href);
            botao.textContent = 'Link copiado!';
        } catch {
            botao.textContent = 'Copie o endereço do navegador';
        }

        window.setTimeout(() => {
            botao.textContent = textoOriginal;
        }, 2000);
    });
});

const campoEmailPerfil = document.querySelector('[data-identificar-perfil]');
const campoCurso = document.querySelector('#curso');
const campoArea = document.querySelector('#areaAtuacao');
const grupoAluno = document.querySelector('[data-campo-aluno]');
const grupoProfessor = document.querySelector('[data-campo-professor]');
const textoPerfil = document.querySelector('#perfil-identificado');

function atualizarCamposDoPerfil() {
    if (!campoEmailPerfil || !campoCurso || !campoArea) return;
    const email = campoEmailPerfil.value.trim().toLowerCase();
    const dominioAluno = campoEmailPerfil.dataset.dominioAluno;
    const dominioProfessor = campoEmailPerfil.dataset.dominioProfessor;
    const aluno = email.endsWith(`@${dominioAluno}`);
    const professor = email.endsWith(`@${dominioProfessor}`);

    campoCurso.required = aluno;
    campoArea.disabled = !professor;
    if (grupoAluno) grupoAluno.hidden = !aluno;
    if (grupoProfessor) grupoProfessor.hidden = !professor;

    if (textoPerfil) {
        if (aluno) textoPerfil.textContent = 'Perfil identificado: Aluno';
        else if (professor) textoPerfil.textContent = 'Perfil identificado: Professor';
        else if (email.includes('@')) textoPerfil.textContent = 'Perfil identificado: Colaborador externo';
        else textoPerfil.textContent = `Aluno: @${dominioAluno} · Professor: @${dominioProfessor} · Outros e-mails: colaborador externo`;
    }
}

campoEmailPerfil?.addEventListener('input', atualizarCamposDoPerfil);
atualizarCamposDoPerfil();

const cursoTcc = document.querySelector('#cursoCadastro');
const turmaTcc = document.querySelector('#turmaCadastro');

function filtrarTurmasDoCurso() {
    if (!cursoTcc || !turmaTcc) return;
    const cursoId = cursoTcc.value;
    [...turmaTcc.options].forEach((opcao) => {
        if (!opcao.value) return;
        opcao.hidden = Boolean(cursoId && opcao.dataset.curso !== cursoId);
        if (opcao.hidden && opcao.selected) turmaTcc.value = '';
    });
}

cursoTcc?.addEventListener('change', filtrarTurmasDoCurso);
filtrarTurmasDoCurso();

const campoOutraArea = document.getElementById('campo-outra-area');
if (campoOutraArea) {
    const area = document.getElementById('area-personalizada');
    const outraArea = document.getElementById('outraArea');
    function atualizarOutraArea() {
        const mostrar = area.checked;
        campoOutraArea.hidden = !mostrar;
        outraArea.disabled = !mostrar;
        outraArea.required = mostrar;
    }
    area.addEventListener('change', atualizarOutraArea);
    atualizarOutraArea();
}

document.querySelectorAll('input[type="password"]').forEach((campo) => {
    const grupo = document.createElement('div');
    grupo.className = 'campo-senha';
    campo.before(grupo);
    grupo.append(campo);

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'visibilidade-senha';
    botao.setAttribute('aria-controls', campo.id);
    botao.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
        <circle cx="12" cy="12" r="3"/>
        <path class="risco-olho" d="m3 3 18 18"/>
    </svg>`;
    grupo.append(botao);

    function atualizarBotao() {
        const acao = campo.type === 'password' ? 'Mostrar' : 'Ocultar';
        const nome = campo.name === 'confirmacao' ? 'confirmação da senha' : 'senha';
        botao.title = acao + ' ' + nome;
        botao.setAttribute('aria-label', botao.title);
    }

    botao.addEventListener('click', () => {
        campo.type = campo.type === 'password' ? 'text' : 'password';
        atualizarBotao();
    });
    atualizarBotao();
});

document.querySelectorAll('.opcoes-areas details').forEach((seletor) => {
    const resumo = seletor.querySelector('summary span');
    seletor.addEventListener('change', () => {
        const marcadas = Array.from(seletor.querySelectorAll('input:checked'));
        resumo.textContent = marcadas.map((campo) => campo.labels[0].textContent.trim()).join(', ') || 'Selecionar áreas';
    });
    seletor.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && seletor.open) {
            seletor.open = false;
            seletor.querySelector('summary').focus();
        }
    });
});

document.addEventListener('click', (evento) => {
    document.querySelectorAll('.filtros .opcoes-areas details[open]').forEach((seletor) => {
        if (!seletor.contains(evento.target)) seletor.open = false;
    });
});

const pdfTcc = document.querySelector('input[type="file"][data-limite-mb]');
if (pdfTcc) {
    const erroPdf = document.getElementById('erro-pdf');
    const limparPdf = document.getElementById('limpar-pdf');
    function validarPdf() {
        const arquivo = pdfTcc.files[0];
        const limite = Number(pdfTcc.dataset.limiteMb);
        let mensagem = '';
        if (arquivo && arquivo.size > limite * 1024 * 1024) {
            mensagem = `O PDF ultrapassa o limite de ${limite} MB. Escolha um arquivo menor ou remova o anexo para continuar.`;
        } else if (arquivo && !/\.pdf$/i.test(arquivo.name) && arquivo.type !== 'application/pdf') {
            mensagem = 'Escolha um arquivo PDF.';
        }
        pdfTcc.setCustomValidity(mensagem);
        pdfTcc.setAttribute('aria-invalid', String(Boolean(mensagem)));
        erroPdf.textContent = mensagem;
        limparPdf.hidden = !arquivo;
    }
    pdfTcc.addEventListener('change', validarPdf);
    limparPdf.addEventListener('click', () => {
        pdfTcc.value = '';
        validarPdf();
        pdfTcc.focus();
    });
}
