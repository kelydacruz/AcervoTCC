import { mongoose } from '../config/conexao.js';

const UsuarioSchema = new mongoose.Schema({
    nome: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 150 },
    senha: { type: String, default: '', select: false },
    versaoSessao: { type: Number, default: 0 },
    recuperacaoSenha: {
        type: new mongoose.Schema({
            identificador: String, codigoHash: String, expiraEm: Date, tentativas: Number,
        }, { _id: false }),
        select: false,
    },
    googleId: { type: String, unique: true, sparse: true, select: false },
    emailVerificado: { type: Boolean, default: false },
    codigoEmailConfirmadoEm: { type: Date, default: null },
    ultimoLogin: { type: Date, default: null },
    perfil: { type: String, enum: ['aluno', 'professor', 'colaborador', 'admin'], required: true },
    ativo: { type: Boolean, default: true },
    removido: { type: Boolean, default: false },
    motivoBloqueio: { type: String, trim: true, maxlength: 500, default: '' },
    curso: { type: String, trim: true, maxlength: 100, default: '' },
    areaAtuacao: { type: String, trim: true, maxlength: 100, default: '' },
}, { timestamps: true });

export default mongoose.models.Usuario || mongoose.model('Usuario', UsuarioSchema);
