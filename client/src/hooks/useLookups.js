import { useEffect, useState } from 'react';
import { servicesApi, usersApi } from '../api/endpoints';

/** Loads services and users once, for the dropdowns on incident and service forms. */
export default function useLookups() {
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([servicesApi.list(), usersApi.list()])
      .then(([s, u]) => {
        if (!active) return;
        setServices(s);
        setUsers(u);
      })
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, []);

  return { services, users, error };
}
