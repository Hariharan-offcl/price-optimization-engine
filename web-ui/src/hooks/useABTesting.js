import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5002/api';

export const useABTesting = () => {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all A/B tests
  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/ab-tests`);
      setTests(res.data.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  // Create a new A/B test
  const createTest = async (testData) => {
    try {
      const res = await axios.post(`${API_BASE}/ab-tests`, testData);
      await fetchTests(); // Refresh list
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.error || err.message);
    }
  };

  // Start a test
  const startTest = async (testId) => {
    try {
      const res = await axios.post(`${API_BASE}/ab-tests/${testId}/start`);
      await fetchTests();
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.error || err.message);
    }
  };

  // Stop a test and determine winner
  const stopTest = async (testId) => {
    try {
      const res = await axios.post(`${API_BASE}/ab-tests/${testId}/stop`);
      await fetchTests();
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.error || err.message);
    }
  };

  // Delete a test
  const deleteTest = async (testId) => {
    try {
      await axios.delete(`${API_BASE}/ab-tests/${testId}`);
      await fetchTests();
      return true;
    } catch (err) {
      throw new Error(err.response?.data?.error || err.message);
    }
  };

  // Get assigned variant for a user
  const getAssignedVariant = async (testId, userId, sessionId) => {
    try {
      const res = await axios.post(`${API_BASE}/ab-tests/${testId}/assign`, {
        user_id: userId,
        session_id: sessionId
      });
      return res.data;
    } catch (err) {
      // If test isn't running, return control as default
      return { variant: 'control', test_id: testId };
    }
  };

  // Record conversion event
  const recordConversion = async (testId, variant, userId, sessionId) => {
    try {
      await axios.post(`${API_BASE}/ab-tests/${testId}/event`, {
        variant,
        event_type: 'conversion',
        user_id: userId,
        session_id: sessionId
      });
    } catch (err) {
      console.error('Failed to record conversion:', err);
    }
  };

  return {
    tests,
    loading,
    error,
    fetchTests,
    createTest,
    startTest,
    stopTest,
    deleteTest,
    getAssignedVariant,
    recordConversion
  };
};

export default useABTesting;
