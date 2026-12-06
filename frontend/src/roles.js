export const homeFor = (role) =>
  role === 'hr' ? '/hr' : role === 'supervisor' ? '/supervisor' : '/'

export const roleLabel = {
  hr: 'HR admin',
  supervisor: 'Supervisor',
  employee: 'Employee',
}

export const menus = {
  employee: [
    { to: '/', label: 'My Targets' },
    { to: '/accomplishments', label: 'Accomplishments' },
    { to: '/ratings', label: 'My Ratings' },
  ],
  supervisor: [
    { to: '/supervisor', label: 'Team Targets' },
    { to: '/supervisor/ratings', label: 'Team Ratings' },
  ],
    hr: [
    { to: '/hr', label: 'Employees' },
    { to: '/hr/periods', label: 'Rating Periods' },
    { to: '/hr/ratings', label: 'All Ratings' },
  ],
}