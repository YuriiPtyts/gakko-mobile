/** An explicit sign-in is required on each app launch, even if university cookies remain. */
export class SessionLifecycle {
  private id = 0;
  private active = false;
  private readyAllowed = false;

  begin(mode: 'login' | 'logout'): number {
    this.id++;
    this.active = true;
    this.readyAllowed = mode === 'login';
    return this.id;
  }
  cancel() { this.id++; this.active = false; this.readyAllowed = false; }
  accepts(attempt: number, ready = false) { return this.active && attempt === this.id && (!ready || this.readyAllowed); }
}
