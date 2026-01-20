import React, { useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';

const OtpVerify = () => {
  const { email } = useParams();
  const navigate = useNavigate();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      setLoading(true);

      const res = await axios.post(
        `http://localhost:8000/user/otp-verify/${email}`,
        { otp }
      );

      if (res.data.success) {
        setSuccess('OTP verified successfully');

        // redirect to change password page
        setTimeout(() => {
          navigate(`/change-password/${email}`);
        }, 1500);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Invalid OTP'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="card p-4 shadow" style={{ width: '360px' }}>
        <h4 className="text-center mb-3">OTP Verification</h4>

        <small className="text-muted d-block mb-2">
          OTP sent to: {email}
        </small>

        {error && (
          <div className="alert alert-danger py-2">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success py-2">
            {success}
          </div>
        )}

        <form onSubmit={handleVerify}>
          <input
            type="text"
            className="form-control mb-3"
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
          />

          <button
            className="btn btn-primary w-100"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OtpVerify;
