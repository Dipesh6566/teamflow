import stripe from '../config/stripe.js';
import Workspace from '../models/Workspace.js';

export const createCheckoutSession = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace) {
      return res.status(404).json({ success: false, message: 'Workspace not found' });
    }

    if (workspace.plan === 'pro') {
      return res.status(400).json({ success: false, message: 'Workspace is already on the Pro plan' });
    }

    // Create a Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          // We would normally create a Price in the Stripe Dashboard and use its ID here.
          // For this example, we define it inline using price_data.
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'TeamFlow Pro Plan',
              description: 'Unlimited projects and tasks',
            },
            unit_amount: 900, // $9.00 in cents
            recurring: {
              interval: 'month',
            },
          },
          quantity: 1,
        },
      ],
      success_url: `http://localhost:5173/workspaces/${workspaceId}/settings?payment=success`,
      cancel_url: `http://localhost:5173/workspaces/${workspaceId}/settings?payment=cancel`,
      metadata: {
        workspaceId: workspaceId.toString(),
      },
    });

    res.status(200).json({ success: true, url: session.url });
  } catch (error) {
    next(error);
  }
};

export const stripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // req.body is a raw buffer because we used express.raw() in server.js
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook Error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const workspaceId = session.metadata.workspaceId;
        const customerId = session.customer;
        
        // Update the workspace plan to PRO and save customer ID
        await Workspace.findByIdAndUpdate(workspaceId, { 
          plan: 'pro',
          stripeCustomerId: customerId
        });
        console.log(`Workspace ${workspaceId} upgraded to PRO with Customer ID: ${customerId}`);
        break;
      }
      case 'customer.subscription.deleted': {
        const customerId = event.data.object.customer;
        
        const workspace = await Workspace.findOneAndUpdate(
          { stripeCustomerId: customerId },
          { plan: 'free' }
        );

        if (workspace) {
          console.log(`Subscription deleted. Workspace ${workspace._id} downgraded to FREE.`);
        } else {
          console.warn(`WARNING: Subscription deleted for customer ${customerId}, but no matching workspace found!`);
        }
        break;
      }
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).end();
  }
};
