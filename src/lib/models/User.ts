import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema({
  name:          { type: String, required: true, trim: true },
  email:         { type: String, required: true, unique: true, lowercase: true, trim: true },
  googleId:      { type: String, default: '' },
  emailVerified: { type: Boolean, default: false },
  verifyToken:   { type: String, default: '' },
  verifyTokenExp: { type: Date, default: null },
  // Changement d'email : la nouvelle adresse n'est appliquée qu'après clic sur le lien envoyé à cette adresse
  pendingEmail:     { type: String, default: '', lowercase: true, trim: true },
  emailChangeToken: { type: String, default: '' },
  emailChangeExp:   { type: Date, default: null },
  loginToken:    { type: String, default: '' },
  loginTokenExp: { type: Date, default: null },
  telephone:     { type: String, default: '' },
  adresse:       { type: String, default: '' },
  cp:            { type: String, default: '' },
  ville:         { type: String, default: '' },
  pays:          { type: String, default: 'France' },
  role:          { type: String, enum: ['user', 'admin'], default: 'user' },
  // Incrémentée à la déconnexion : invalide toutes les sessions émises avant (révocation côté serveur)
  sessionVersion: { type: Number, default: 0 },
  lastLoginAt:   { type: Date, default: null },
}, { timestamps: true });

// Minimisation des données (RGPD) — suppression automatique par MongoDB (index TTL) :
// - comptes jamais vérifiés : 7 jours après leur création
UserSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600, partialFilterExpression: { emailVerified: false } });
// - comptes clients inactifs : 3 ans après la dernière connexion (recommandation CNIL). Les commandes,
//   soumises à l'obligation de conservation comptable (10 ans), sont conservées dans leur propre collection.
UserSchema.index({ lastLoginAt: 1 }, { expireAfterSeconds: 3 * 365 * 24 * 3600, partialFilterExpression: { role: 'user' } });

delete (mongoose.models as any).User;
export default mongoose.model('User', UserSchema);
