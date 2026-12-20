import { Routes } from '@angular/router';
import { HomeComponent } from './Home/home.component';
import { LoginComponent } from './Login/login.component';
import { RegisterComponent } from './Register/register.component';
import { DashboardComponent } from './Dashboard/dashboard.component';
import { AdminComponent } from './Admin/admin.component';
import { adminGuard, authGuard } from './Guards/auth.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  // Logged-in User Workspace (Profile + Assigned Tasks)
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  // Admin Control Panel (Task Assignment + All Users CRUD + Summary)
  { path: 'admin', component: AdminComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' }
];
