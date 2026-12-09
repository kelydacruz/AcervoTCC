export function obterId(valor) {
    if (typeof valor?.toHexString === 'function') return valor.toHexString();
    return String(valor?._id || valor?.id || valor || '');
}

export function usuarioEhDono(usuario, publicacao) {
    if (!usuario || !publicacao) return false;
    const autorId = obterId(publicacao.autor || publicacao.autorId);
    return Boolean(autorId) && autorId === obterId(usuario);
}

export function podePublicarTcc(usuario) {
    return usuario?.perfil === 'aluno';
}

export function usuarioEhProfessor(usuario) {
    return usuario?.perfil === 'professor';
}

export function usuarioEhAdmin(usuario) {
    return usuario?.perfil === 'admin';
}

export function podeModerar(usuario) {
    return usuarioEhProfessor(usuario) || usuarioEhAdmin(usuario);
}
