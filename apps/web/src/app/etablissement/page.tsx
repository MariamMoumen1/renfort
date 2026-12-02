// /etablissement renvoie directement vers le tableau de bord.
import { redirect } from 'next/navigation';

export default function Etablissement() {
  redirect('/etablissement/dashboard');
}