import React from "react";
import { Card, Typography, Button } from "antd";
import { useNavigate } from "react-router-dom";
import {
  CreditCardOutlined, LockOutlined, SafetyCertificateOutlined,
  ThunderboltOutlined, ShoppingOutlined,
} from "@ant-design/icons";

const { Title } = Typography;

/**
 * Saved payment methods.
 *
 * Cards are never stored by this site: Razorpay saves them (tokenised, RBI
 * compliant) when the customer ticks "save card" in Razorpay checkout, and
 * offers them again on the next payment because checkout sends the same
 * Razorpay customer id. So there is nothing to list or add here; this page
 * explains that instead of the old mock that showed fake cards and asked for
 * a raw card number + CVV it never used.
 */
const PaymentMethods: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Card className="payment-methods-card" bordered={false}>
      <Title level={3} className="section-title mb-4">Saved Payment Methods</Title>

      <div className="account-empty-state">
        <div className="aes-icon"><CreditCardOutlined /></div>
        <h3 className="aes-title">Your cards are saved securely at checkout</h3>
        <p className="aes-text">
          When you pay online, tick <strong>"Save this card"</strong> in the secure Razorpay window.
          Next time, your saved cards and UPI IDs appear there automatically, ready in one tap.
        </p>

        <div className="aes-steps">
          <div className="aes-step">
            <span className="aes-step-icon"><ShoppingOutlined /></span>
            <span>Place an order and choose <strong>Pay Online</strong></span>
          </div>
          <div className="aes-step">
            <span className="aes-step-icon"><CreditCardOutlined /></span>
            <span>Enter your card and tick <strong>Save this card</strong></span>
          </div>
          <div className="aes-step">
            <span className="aes-step-icon"><ThunderboltOutlined /></span>
            <span>Pay faster next time with your saved card</span>
          </div>
        </div>

        <ul className="aes-perks">
          <li><LockOutlined /> We never see or store your card number</li>
          <li><SafetyCertificateOutlined /> Tokenised as per RBI guidelines</li>
        </ul>

        <Button type="primary" size="large" className="aes-primary" onClick={() => navigate("/products")}>
          Continue shopping
        </Button>
      </div>
    </Card>
  );
};

export default PaymentMethods;
