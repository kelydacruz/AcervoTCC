export function listaAreas(valor) {
    const valores = Array.isArray(valor) ? valor : [valor];
    return [...new Set(valores.filter((item) => typeof item === 'string')
        .map((item) => item.trim()).filter(Boolean))];
}

export function areasParaEdicao(ativas, registro) {
    const nomes = listaAreas(registro?.area);
    const personalizada = registro?.areaPersonalizada ? (registro.outraArea || nomes.at(-1)) : '';
    const historicas = nomes.filter((nome) => nome !== personalizada && !ativas.some((item) => item.nome === nome));
    return [...ativas, ...historicas.map((nome) => ({ nome }))];
}

export function dadosArea(body) {
    const selecionadas = listaAreas(body.area);
    const areaPersonalizada = selecionadas.includes('__outra__');
    const outraArea = areaPersonalizada ? String(body.outraArea || '').trim() : '';
    const area = listaAreas([...selecionadas.filter((nome) => nome !== '__outra__'), outraArea]);
    return { area, areaPersonalizada, outraArea };
}

export function erroAreas(dados, opcoes) {
    if (dados.areaPersonalizada && (dados.outraArea.length < 2 || dados.outraArea.length > 100)) {
        return 'Informe a outra área (2 a 100 caracteres).';
    }
    if (!dados.area.length || dados.area.some((nome) =>
        nome !== dados.outraArea && !opcoes.some((opcao) => opcao.nome === nome))) {
        return 'Selecione uma ou mais áreas cadastradas ou a opção Outra área.';
    }
    return '';
}

export function linkValido(link) {
    if (!link) return true;
    if (link.length > 2048 || !/^https?:\/\//i.test(link)) return false;
    try {
        const url = new URL(link);
        return Boolean(url.hostname) && !url.username && !url.password;
    } catch {
        return false;
    }
}
