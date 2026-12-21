import React, { useEffect, useState } from "react";
import { Form, Input, Button, Collapse, Skeleton } from "antd";
import {
  PhoneOutlined,
  MailOutlined,
  EnvironmentOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { useLocation } from "react-router-dom";
import { getFaqs, type FaqData } from "../../services/faqApi";
import { useStoreConfig } from "../../hooks/useStoreConfig";

const { Panel } = Collapse;

const CustomerSupport: React.FC = () => {
  const [form] = Form.useForm();
  const [faqData, setFaqData] = useState<FaqData[]>([]);

  const { hash } = useLocation();
  // Contact details come from Admin → Settings → Store Information
  const store = useStoreConfig();
  const phone = store?.contactPhone?.trim();
  const email = store?.contactEmail?.trim();
  const address = store?.storeAddress?.trim();

  useEffect(() => {
    getFaqs().then(setFaqData);
  }, []);

  // Footer "FAQ" links to /customer-support#faq: scroll there once FAQs load
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => clearTimeout(t);
  }, [hash, faqData.length]);

  return (
    <div className="support-container container py-5">
      <h1 className="main-title mb-5">Customer Support</h1>

      <div className="row g-4">
        {/* Left Column: Get in Touch */}
        <div className="col-lg-4">
          <div className="info-card p-4 mb-4">
            <h3 className="section-subtitle mb-1">Get in Touch</h3>
            {store?.storeName && <p className="text-muted mb-4">{store.storeName}</p>}

            {!store ? (
              <Skeleton active paragraph={{ rows: 5 }} title={false} />
            ) : (
              <>
                {phone && (
                  <div className="contact-item d-flex mb-3">
                    <PhoneOutlined className="icon" />
                    <div>
                      <strong>Phone</strong>
                      <p><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></p>
                    </div>
                  </div>
                )}
                {email && (
                  <div className="contact-item d-flex mb-3">
                    <MailOutlined className="icon" />
                    <div>
                      <strong>Email</strong>
                      <p>
                        <a href={`mailto:${email}`}>{email}</a>
                        <br />
                        <span>We reply within 24 hours</span>
                      </p>
                    </div>
                  </div>
                )}
                {address && (
                  <div className="contact-item d-flex">
                    <EnvironmentOutlined className="icon" />
                    <div>
                      <strong>Address</strong>
                      <p style={{ whiteSpace: "pre-line" }}>{address}</p>
                    </div>
                  </div>
                )}
                {!phone && !email && !address && (
                  <p className="text-muted mb-0">Use the form to send us a message and we'll get back to you.</p>
                )}
              </>
            )}
          </div>
          <Button
            type="primary"
            block
            icon={<MessageOutlined />}
            className="chat-btn"
          >
            Start Live Chat
          </Button>
        </div>

        {/* Right Column: Contact Form & FAQ */}
        <div className="col-lg-8">
          <div className="form-card p-4 mb-4">
            <h3 className="section-subtitle mb-4">Send us a Message</h3>
            <Form
              form={form}
              layout="vertical"
              onFinish={(v) => console.log(v)}
            >
              <div className="row">
                <div className="col-md-6">
                  <Form.Item name="name" label="Name">
                    <Input placeholder="Your Name" />
                  </Form.Item>
                </div>
                <div className="col-md-6">
                  <Form.Item name="email" label="Email">
                    <Input placeholder="Your Email" />
                  </Form.Item>
                </div>
              </div>
              <Form.Item name="subject" label="Subject">
                <Input placeholder="Subject" />
              </Form.Item>
              <Form.Item name="message" label="Message">
                <Input.TextArea rows={4} placeholder="How can we help?" />
              </Form.Item>
              <Button type="primary" htmlType="submit" className="submit-btn">
                Submit
              </Button>
            </Form>
          </div>

          <div className="faq-card p-4" id="faq">
            <h3 className="section-subtitle mb-4">
              Frequently Asked Questions
            </h3>
            {faqData.length > 0 ? (
              <Collapse ghost expandIconPosition="end" className="support-faq">
                {faqData.map((faq) => (
                  <Panel header={faq.question} key={faq._id}>
                    <p>{faq.answer}</p>
                  </Panel>
                ))}
              </Collapse>
            ) : (
              <p>No FAQs available at the moment.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerSupport;
