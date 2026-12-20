import mongoose, { Schema } from 'mongoose';

const OrderSchema = new Schema({
  customer: {
    prenom:    { type: String, required: true },
    nom:       { type: String, required: true },
    email:     { type: String, required: true },
    telephone: { type: String, default: '' },
    adresse:   { type: String, required: true },
    cp:        { type: String, required: true },
    ville:     { type: String, required: true },
    pays:      { type: String, required: true },
  },
  items: [{
    _id:   { type: String, required: true },
    name:  { type: String, required: true },
    price: { type: Number, required: true },
    qty:   { type: Number, required: true },
    image: { type: String, default: '' },
  }],
  orderNumber: { type: Number, unique: true },
  userId:     { type: String, default: '' },
  subtotal:   { type: Number, required: true },
  discount:   { type: Number, default: 0 },
  shipping:   { type: Number, required: true },
  total:      { type: Number, required: true },
  promoCode:  { type: String, default: '' },
  status:          { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'], default: 'confirmed' },
  stripeSessionId: { type: String, default: '' },
  // Preuve de l'acceptation des CGV (date et version des CGV acceptées)
  cgvAcceptedAt:   { type: Date, default: null },
  cgvVersion:      { type: String, default: '' },
}, { timestamps: true });

// Garde-fou contre les doublons : une session Stripe ne peut produire qu'une commande
OrderSchema.index(
  { stripeSessionId: 1 },
  { unique: true, partialFilterExpression: { stripeSessionId: { $type: 'string', $gt: '' } } },
);

export default mongoose.models.Order ?? mongoose.model('Order', OrderSchema);
