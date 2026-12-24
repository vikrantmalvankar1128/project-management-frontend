import { NavLink } from "react-router-dom";

export default function ScreeningNav() {
  const linkClass = ({ isActive }) =>
    `px-4 py-2 rounded-md text-sm font-medium ${
      isActive ? "bg-indigo-600 text-white" : "bg-white text-gray-700 border"
    }`;

  return (
    <div className="flex flex-wrap gap-2 mb-6">
      <NavLink to="/screening" end className={linkClass}>
        Assessments
      </NavLink>
      <NavLink to="/screening/roles" className={linkClass}>
        Roles
      </NavLink>
      <NavLink to="/screening/questionnaires" className={linkClass}>
        Questionnaires
      </NavLink>
    </div>
  );
}
