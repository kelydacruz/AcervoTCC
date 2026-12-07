// Executado no head para aplicar a preferência antes de desenhar a página.
(() => {
    const chave = 'acervotcc-tema';
    const pagina = document.documentElement;
    const sistema = window.matchMedia('(prefers-color-scheme: dark)');
    let preferencia = null;

    function temaValido(valor) {
        return valor === 'claro' || valor === 'escuro';
    }

    function atualizarBotao() {
        const botao = document.querySelector('[data-alternar-tema]');
        if (!botao) return;
        const escuro = pagina.dataset.tema === 'escuro';
        botao.hidden = false;
        botao.setAttribute('aria-pressed', String(escuro));
        botao.title = escuro ? 'Ativar tema claro' : 'Ativar tema escuro';
    }

    function aplicarTema() {
        const tema = preferencia || (sistema.matches ? 'escuro' : 'claro');
        pagina.dataset.tema = tema;
        document.querySelector('meta[name="theme-color"]')?.setAttribute(
            'content', tema === 'escuro' ? '#101c17' : '#f6fbf9',
        );
        atualizarBotao();
    }

    // Alguns navegadores bloqueiam o armazenamento; a troca continua funcionando.
    try {
        const salva = localStorage.getItem(chave);
        if (temaValido(salva)) preferencia = salva;
    } catch { /* Sem armazenamento, usamos a preferência do dispositivo. */ }
    aplicarTema();

    document.addEventListener('DOMContentLoaded', () => {
        atualizarBotao();
        document.querySelector('[data-alternar-tema]')?.addEventListener('click', () => {
            preferencia = pagina.dataset.tema === 'escuro' ? 'claro' : 'escuro';
            aplicarTema();
            try { localStorage.setItem(chave, preferencia); } catch { /* A escolha vale nesta página. */ }
        });
    });

    sistema.addEventListener('change', () => {
        if (!preferencia) aplicarTema();
    });
    window.addEventListener('storage', (evento) => {
        if (evento.key !== chave && evento.key !== null) return;
        preferencia = temaValido(evento.newValue) ? evento.newValue : null;
        aplicarTema();
    });
})();

(() => {
    const chave = 'acervotcc-leitura';
    const padrao = { tamanho: '100', contraste: false, simples: false, foco: false, movimento: false };
    const atributos = { contraste: 'data-alto-contraste', simples: 'data-leitura-simples', foco: 'data-destacar-foco', movimento: 'data-reduzir-movimento' };
    const preferencias = { ...padrao };
    try {
        const salvo = JSON.parse(localStorage.getItem(chave));
        if (['125', '150', '200'].includes(salvo?.tamanho)) preferencias.tamanho = salvo.tamanho;
        for (const opcao of Object.keys(atributos)) preferencias[opcao] = salvo?.[opcao] === true;
    } catch { /* O site também funciona com armazenamento bloqueado. */ }

    function aplicar() {
        document.documentElement.dataset.tamanho = preferencias.tamanho;
        for (const [opcao, atributo] of Object.entries(atributos)) {
            document.documentElement.toggleAttribute(atributo, preferencias[opcao]);
        }
    }
    function salvar() {
        aplicar();
        try { localStorage.setItem(chave, JSON.stringify(preferencias)); } catch { /* Vale nesta página. */ }
    }
    aplicar();
    document.addEventListener('DOMContentLoaded', () => {
        const painel = document.querySelector('.ajustes-controles');
        if (!painel) return;
        function preencher() {
            painel.querySelector('input[value="' + preferencias.tamanho + '"]').checked = true;
            for (const campo of painel.querySelectorAll('[data-ajuste]')) campo.checked = preferencias[campo.dataset.ajuste];
        }
        preencher();
        painel.hidden = false;
        painel.addEventListener('change', ({ target }) => {
            if (target.name === 'tamanho') preferencias.tamanho = target.value;
            else if (target.dataset.ajuste in atributos) preferencias[target.dataset.ajuste] = target.checked;
            salvar();
        });
        painel.querySelector('#restaurar-ajustes').addEventListener('click', () => {
            Object.assign(preferencias, padrao);
            preencher();
            salvar();
            painel.querySelector('#estado-ajustes').textContent = 'Preferências padrão restauradas.';
        });
    });
})();
