// /admin renvoie vers la première page du back-office.
import { redirect } from 'next/navigation';

export default function AdminAccueil() {
  redirect('/admin/demandes');
}