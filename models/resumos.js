import Usuario from './usuario.js';
import Tcc from './tcc.js';
import Ideia from './ideia.js';
import Comentario from './comentario.js';
import Curso from './curso.js';
import Turma from './turma.js';
import AreaAtuacao from './areaAtuacao.js';
import {
    usuarios,
    tccs,
    ideias,
    comentarios,
    cursos,
    areasAtuacao,
    turmas,
} from '../data/mock.js';
import { usandoMongo } from '../config/banco.js';

// Funções de resumos: cada consulta usa MongoDB ou os dados locais de demonstração.
export async function resumoDoPainel(usuarioId, incluirMeuTcc = false) {
    if (usandoMongo()) {
        // As contagens são independentes, então Promise.all consulta todas ao mesmo tempo.
        const [totalTccs, totalIdeias, totalComentarios, meuTcc] = await Promise.all([
            Tcc.countDocuments({ autor: usuarioId }),
            Ideia.countDocuments({ autor: usuarioId }),
            Comentario.countDocuments({ autor: usuarioId }),
            incluirMeuTcc ? Tcc.findOne({ autor: usuarioId }).select('titulo status feedbackOrientador').lean() : null,
        ]);
        return { totalTccs, totalIdeias, totalComentarios, meuTcc };
    }

    return {
        meuTcc: incluirMeuTcc ? tccs.find((tcc) => tcc.autorId === String(usuarioId)) : null,
        totalTccs: tccs.filter((tcc) => tcc.autorId === String(usuarioId)).length,
        totalIdeias: ideias.filter((ideia) => ideia.autorId === String(usuarioId)).length,
        totalComentarios: comentarios.filter((comentario) => comentario.autorId === String(usuarioId)).length,
    };
}

export async function resumoAdministrativo() {
    if (usandoMongo()) {
        const [totalUsuarios, totalAlunos, totalProfessores, tccsPendentes, totalCursos, totalTurmas, totalIdeias, totalAreas] = await Promise.all([
            Usuario.countDocuments({ removido: { $ne: true } }),
            Usuario.countDocuments({ perfil: 'aluno', removido: { $ne: true } }),
            Usuario.countDocuments({ perfil: 'professor', removido: { $ne: true } }),
            Tcc.countDocuments({ status: { $in: ['em_analise', 'correcao_solicitada'] } }),
            Curso.countDocuments(),
            Turma.countDocuments(),
            Ideia.countDocuments(),
            AreaAtuacao.countDocuments(),
        ]);
        return { totalUsuarios, totalAlunos, totalProfessores, tccsPendentes, totalCursos, totalTurmas, totalIdeias, totalAreas };
    }
    return {
        totalUsuarios: usuarios.filter((usuario) => !usuario.removido).length,
        totalAlunos: usuarios.filter((usuario) => !usuario.removido && usuario.perfil === 'aluno').length,
        totalProfessores: usuarios.filter((usuario) => !usuario.removido && usuario.perfil === 'professor').length,
        tccsPendentes: tccs.filter((tcc) => ['em_analise', 'correcao_solicitada'].includes(tcc.status)).length,
        totalCursos: cursos.length,
        totalTurmas: turmas.length,
        totalAreas: areasAtuacao.length,
        totalIdeias: ideias.length,
    };
}

