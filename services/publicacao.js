export function dadosPublicacao(body) {
    const areaPersonalizada = body.area === '__outra__';
    const area = areaPersonalizada ? body.outraArea : body.area;
    return {
        area: String(area || '').trim().replace(/\s+/g, ' '),
        areaPersonalizada,
        linkProjeto: String(body.linkProjeto || '').trim(),
    };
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
