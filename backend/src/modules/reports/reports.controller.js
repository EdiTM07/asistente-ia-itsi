import { sendOk } from '../../shared/http/responses.js';

export function createReportsController({ reportsService }) {
  return {
    async executive(req, res, next) {
      try {
        return sendOk(res, await reportsService.getExecutive(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async usage(req, res, next) {
      try {
        return sendOk(res, await reportsService.getUsage(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async topics(req, res, next) {
      try {
        return sendOk(res, await reportsService.getTopics(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async gaps(req, res, next) {
      try {
        return sendOk(res, await reportsService.getGaps(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async tickets(req, res, next) {
      try {
        return sendOk(res, await reportsService.getTickets(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async satisfaction(req, res, next) {
      try {
        return sendOk(res, await reportsService.getSatisfaction(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async documents(req, res, next) {
      try {
        return sendOk(res, await reportsService.getDocuments(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async ai(req, res, next) {
      try {
        return sendOk(res, await reportsService.getAiPerformance(req.validated.query));
      } catch (err) {
        return next(err);
      }
    },
    async exportData(req, res, next) {
      try {
        const result = await reportsService.exportReport(req.validated.query);
        res.setHeader('Content-Type', result.contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
        return res.status(200).send(result.body);
      } catch (err) {
        return next(err);
      }
    },
    async aiSummary(req, res, next) {
      try {
        return sendOk(res, await reportsService.draftAiSummary(req.validated.body));
      } catch (err) {
        return next(err);
      }
    },
    async generateDemo(req, res, next) {
      try {
        return sendOk(res, await reportsService.generateDemoData(req.user.id));
      } catch (err) {
        return next(err);
      }
    },
    async clearDemo(req, res, next) {
      try {
        return sendOk(res, await reportsService.clearDemoData(req.user.id));
      } catch (err) {
        return next(err);
      }
    },
  };
}
